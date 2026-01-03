import shutil
import os
from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import List
from datetime import datetime

router = APIRouter(
    prefix="/upload",
    tags=["Uploads"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/image/", response_model=dict)
async def upload_image(file: UploadFile = File(...)):
    try:
        # Validate file type
        if not file.content_type.startswith('image/'):
            raise HTTPException(status_code=400, detail="File must be an image")
            
        # Create unique filename
        timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
        filename = f"{timestamp}_{file.filename}"
        file_path = os.path.join(UPLOAD_DIR, filename)
        
        # Save file
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Return URL (In production, this would be a full URL serves by static files)
        # For local dev, we will serve 'uploads' directory statically
        return {"url": f"http://localhost:8000/static/{filename}"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
