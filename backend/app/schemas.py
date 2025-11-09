from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List

class UserBase(BaseModel):
    email: EmailStr
    username: str

class UserCreate(UserBase):
    password: str

class User(UserBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class DocumentBase(BaseModel):
    title: str
    content: Optional[str] = ""
    is_public: Optional[bool] = False

class DocumentCreate(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    is_public: Optional[bool] = None

class Document(DocumentBase):
    id: int
    owner_id: int
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True

class CollaborationBase(BaseModel):
    document_id: int
    user_id: int
    can_edit: bool = True

class CollaborationCreate(CollaborationBase):
    pass

class Collaboration(CollaborationBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

class ShareDocumentRequest(BaseModel):
    email: str
    can_edit: bool = True

class CollaboratorInfo(BaseModel):
    id: int
    email: str
    username: str
    can_edit: bool
    
    class Config:
        from_attributes = True

class DocumentWithCollaborators(Document):
    collaborators: List[CollaboratorInfo] = []
    is_owner: bool = False
    permission: Optional[str] = None  # 'owner', 'edit', 'view'
