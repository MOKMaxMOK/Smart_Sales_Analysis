import secrets

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ....core.security import create_access_token, hash_password, verify_password
from ....db.database import get_db
from ....models import User
from ....schemas.auth import LoginRequest, RegisterRequest, TokenResponse
from ...deps import session_dep

router = APIRouter(tags=["Authentication"])


@router.post("/auth/guest", response_model=TokenResponse)
def guest_token(db: Session = Depends(get_db)):
    """Issue a local anonymous workspace token; no sign-up is required."""
    email = f"guest-{secrets.token_hex(8)}@local.salesai"
    user = User(email=email, password_hash=hash_password(secrets.token_urlsafe(32)), is_guest=True)
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token(str(user.id)))


@router.post("/auth/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(409, "Email already registered")
    user = User(email=payload.email, password_hash=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token(str(user.id)))


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    return TokenResponse(access_token=create_access_token(str(user.id)))
