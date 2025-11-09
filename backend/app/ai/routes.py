from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import Optional
import os
from openai import OpenAI
from ..auth.routes import get_current_user
from ..models import User

router = APIRouter()

# Initialize OpenAI client (optional - will work with mock if no API key)
openai_api_key = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key=openai_api_key) if openai_api_key else None

class AIRequest(BaseModel):
    text: str
    action: str  # 'continue', 'summarize', 'fix_grammar', 'make_professional', 'make_casual'
    context: Optional[str] = None

class AIResponse(BaseModel):
    result: str
    action: str

@router.post("/assist", response_model=AIResponse)
async def ai_assist(
    request: AIRequest,
    current_user: User = Depends(get_current_user)
):
    """
    AI writing assistant endpoint.
    Actions: continue, summarize, fix_grammar, make_professional, make_casual
    """
    
    # Mock responses if no OpenAI API key (for demo purposes)
    if not client:
        mock_responses = {
            'continue': f"{request.text} This is where the AI would continue your writing based on context...",
            'summarize': f"Summary: {request.text[:100]}... (AI would provide an intelligent summary here)",
            'fix_grammar': f"{request.text} (grammar corrected)",
            'make_professional': f"In a professional context: {request.text}",
            'make_casual': f"Hey, so basically: {request.text}"
        }
        return AIResponse(
            result=mock_responses.get(request.action, request.text),
            action=request.action
        )
    
    # Real OpenAI integration
    try:
        prompts = {
            'continue': f"Continue writing this text naturally:\n\n{request.text}\n\nContinuation:",
            'summarize': f"Provide a concise summary of this text:\n\n{request.text}\n\nSummary:",
            'fix_grammar': f"Fix any grammar and spelling errors in this text:\n\n{request.text}\n\nCorrected:",
            'make_professional': f"Rewrite this in a professional tone:\n\n{request.text}\n\nProfessional version:",
            'make_casual': f"Rewrite this in a casual, friendly tone:\n\n{request.text}\n\nCasual version:"
        }
        
        prompt = prompts.get(request.action, request.text)
        
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a helpful writing assistant. Be concise and natural."},
                {"role": "user", "content": prompt}
            ],
            max_tokens=500,
            temperature=0.7
        )
        
        result = response.choices[0].message.content.strip()
        
        return AIResponse(result=result, action=request.action)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")

@router.post("/chat")
async def ai_chat(
    request: AIRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Chat with AI about the document.
    """
    if not client:
        return {
            "message": "AI chat would respond here. Add OPENAI_API_KEY to enable real AI responses.",
            "question": request.text
        }
    
    try:
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "You are a helpful assistant helping with document writing and editing."},
                {"role": "user", "content": request.text}
            ],
            max_tokens=300
        )
        
        return {
            "message": response.choices[0].message.content.strip(),
            "question": request.text
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")
