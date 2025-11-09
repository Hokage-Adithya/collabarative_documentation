import socketio
from .connection_manager import manager
from ..auth.utils import decode_access_token
from ..database import SessionLocal
from ..models import User

sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins='*',
    logger=True,
    engineio_logger=True
)

@sio.event
async def connect(sid, environ, auth):
    print(f"Client {sid} attempting to connect")
    print(f"Auth data: {auth}")
    
    # Authenticate user
    token = auth.get('token') if auth else None
    if not token:
        print(f"No token provided for {sid}")
        await sio.disconnect(sid)
        return False
    
    print(f"Token received: {token[:20]}...")
    payload = decode_access_token(token)
    if not payload:
        print(f"Invalid token for {sid}")
        await sio.disconnect(sid)
        return False
    
    print(f"Token decoded successfully for {payload.get('sub')}")
    
    # Save user info in session
    async with sio.session(sid) as session:
        session['email'] = payload.get('sub')
        session['user_id'] = None
        
        # Get user from database
        db = SessionLocal()
        try:
            user = db.query(User).filter(User.email == payload.get('sub')).first()
            if user:
                session['user_id'] = user.id
                session['username'] = user.username
                print(f"User {user.username} (ID: {user.id}) connected with sid {sid}")
        finally:
            db.close()
    
    return True

@sio.event
async def disconnect(sid):
    print(f"Client {sid} disconnected")
    
    # Get session info
    async with sio.session(sid) as session:
        document_id = session.get('document_id')
        if document_id:
            manager.disconnect(document_id, sid)
            # Notify others in the document
            await sio.emit('user_left', {
                'user_id': session.get('user_id'),
                'username': session.get('username')
            }, room=f"document_{document_id}", skip_sid=sid)

@sio.event
async def join_document(sid, data):
    document_id = data.get('document_id')
    if not document_id:
        return {'error': 'Document ID required'}
    
    async with sio.session(sid) as session:
        user_id = session.get('user_id')
        username = session.get('username')
        
        # Leave previous document if any
        old_document_id = session.get('document_id')
        if old_document_id:
            await sio.leave_room(sid, f"document_{old_document_id}")
            manager.disconnect(old_document_id, sid)
        
        # Join new document
        await sio.enter_room(sid, f"document_{document_id}")
        manager.connect(document_id, sid)
        session['document_id'] = document_id
        
        # Notify others
        await sio.emit('user_joined', {
            'user_id': user_id,
            'username': username
        }, room=f"document_{document_id}", skip_sid=sid)
        
        # Send cursor positions
        cursors = await manager.get_cursor_positions(document_id)
        return {
            'success': True,
            'active_users': manager.get_active_users(document_id),
            'cursors': cursors
        }

@sio.event
async def text_change(sid, data):
    async with sio.session(sid) as session:
        document_id = session.get('document_id')
        user_id = session.get('user_id')
        username = session.get('username')
        
        if not document_id:
            return {'error': 'Not in a document'}
        
        # Broadcast change to others in the document
        await sio.emit('text_change', {
            'user_id': user_id,
            'username': username,
            'changes': data.get('changes'),
            'version': data.get('version')
        }, room=f"document_{document_id}", skip_sid=sid)
        
        return {'success': True}

@sio.event
async def cursor_move(sid, data):
    async with sio.session(sid) as session:
        document_id = session.get('document_id')
        user_id = session.get('user_id')
        username = session.get('username')
        
        if not document_id:
            return {'error': 'Not in a document'}
        
        position = {
            'line': data.get('line'),
            'column': data.get('column')
        }
        
        # Save cursor position in Redis
        await manager.save_cursor_position(document_id, user_id, position)
        
        # Broadcast cursor position to others
        await sio.emit('cursor_move', {
            'user_id': user_id,
            'username': username,
            'position': position
        }, room=f"document_{document_id}", skip_sid=sid)
        
        return {'success': True}

@sio.event
async def selection_change(sid, data):
    async with sio.session(sid) as session:
        document_id = session.get('document_id')
        user_id = session.get('user_id')
        username = session.get('username')
        
        if not document_id:
            return {'error': 'Not in a document'}
        
        # Broadcast selection to others
        await sio.emit('selection_change', {
            'user_id': user_id,
            'username': username,
            'selection': data.get('selection')
        }, room=f"document_{document_id}", skip_sid=sid)
        
        return {'success': True}
