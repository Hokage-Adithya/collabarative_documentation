from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models import Document, User, Collaboration
from ..schemas import (
    Document as DocumentSchema, 
    DocumentCreate, 
    DocumentUpdate,
    ShareDocumentRequest,
    CollaboratorInfo,
    DocumentWithCollaborators
)
from ..auth.routes import get_current_user

router = APIRouter()

@router.post("/", response_model=DocumentSchema, status_code=status.HTTP_201_CREATED)
def create_document(
    document: DocumentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    db_document = Document(
        title=document.title,
        content=document.content,
        is_public=document.is_public,
        owner_id=current_user.id
    )
    db.add(db_document)
    db.commit()
    db.refresh(db_document)
    return db_document

@router.get("/", response_model=List[DocumentSchema])
def get_documents(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Get documents owned by user or shared with user
    owned_docs = db.query(Document).filter(Document.owner_id == current_user.id).all()
    shared_docs = db.query(Document).join(Collaboration).filter(
        Collaboration.user_id == current_user.id
    ).all()
    
    # Combine and deduplicate
    all_docs = {doc.id: doc for doc in owned_docs + shared_docs}.values()
    return list(all_docs)[skip:skip + limit]

@router.get("/{document_id}", response_model=DocumentSchema)
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check permissions
    is_owner = document.owner_id == current_user.id
    is_collaborator = db.query(Collaboration).filter(
        Collaboration.document_id == document_id,
        Collaboration.user_id == current_user.id
    ).first() is not None
    
    if not (is_owner or is_collaborator or document.is_public):
        raise HTTPException(status_code=403, detail="Not authorized to access this document")
    
    return document

@router.put("/{document_id}", response_model=DocumentSchema)
def update_document(
    document_id: int,
    document_update: DocumentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check edit permissions
    is_owner = document.owner_id == current_user.id
    collaboration = db.query(Collaboration).filter(
        Collaboration.document_id == document_id,
        Collaboration.user_id == current_user.id,
        Collaboration.can_edit == True
    ).first()
    
    if not (is_owner or collaboration):
        raise HTTPException(status_code=403, detail="Not authorized to edit this document")
    
    # Update fields
    if document_update.title is not None:
        document.title = document_update.title
    if document_update.content is not None:
        document.content = document_update.content
    if document_update.is_public is not None:
        document.is_public = document_update.is_public
    
    db.commit()
    db.refresh(document)
    return document

@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the owner can delete this document")
    
    db.delete(document)
    db.commit()
    return None

@router.post("/{document_id}/share")
def share_document(
    document_id: int,
    share_request: ShareDocumentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the owner can share this document")
    
    # Find user by email
    user_to_share = db.query(User).filter(User.email == share_request.email).first()
    if not user_to_share:
        raise HTTPException(status_code=404, detail="User not found with that email")
    
    if user_to_share.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot share document with yourself")
    
    # Check if collaboration already exists
    existing = db.query(Collaboration).filter(
        Collaboration.document_id == document_id,
        Collaboration.user_id == user_to_share.id
    ).first()
    
    if existing:
        # Update permissions
        existing.can_edit = share_request.can_edit
        db.commit()
        return {"message": "Permissions updated successfully"}
    
    collaboration = Collaboration(
        document_id=document_id,
        user_id=user_to_share.id,
        can_edit=share_request.can_edit
    )
    db.add(collaboration)
    db.commit()
    return {"message": "Document shared successfully"}

@router.get("/{document_id}/collaborators", response_model=List[CollaboratorInfo])
def get_collaborators(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check if user has access
    is_owner = document.owner_id == current_user.id
    is_collaborator = db.query(Collaboration).filter(
        Collaboration.document_id == document_id,
        Collaboration.user_id == current_user.id
    ).first() is not None
    
    if not (is_owner or is_collaborator):
        raise HTTPException(status_code=403, detail="Not authorized to view collaborators")
    
    collaborations = db.query(Collaboration).filter(
        Collaboration.document_id == document_id
    ).all()
    
    result = []
    for collab in collaborations:
        user = db.query(User).filter(User.id == collab.user_id).first()
        if user:
            result.append({
                "id": user.id,
                "email": user.email,
                "username": user.username,
                "can_edit": collab.can_edit
            })
    
    return result

@router.delete("/{document_id}/collaborators/{user_id}")
def remove_collaborator(
    document_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    if document.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the owner can remove collaborators")
    
    collaboration = db.query(Collaboration).filter(
        Collaboration.document_id == document_id,
        Collaboration.user_id == user_id
    ).first()
    
    if not collaboration:
        raise HTTPException(status_code=404, detail="Collaboration not found")
    
    db.delete(collaboration)
    db.commit()
    return {"message": "Collaborator removed successfully"}
