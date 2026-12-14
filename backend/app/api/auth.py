from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_user
from app.core.security import create_access_token, hash_password, verify_password
from app.database.db import get_db
from app.database.models import User
from app.schemas.user import LoginRequest, TokenResponse, UserRead, UserRegister

router = APIRouter(prefix="/api", tags=["auth"])

# A real scrypt hash so an unknown email costs the same as a wrong password.
# shortcut: fixed dummy salt, rotate it only if scrypt parameters change
_DUMMY_PASSWORD_HASH = (
    "scrypt$16384$8$1$lpkIlHUAYmfVy9uUsC+KUw==$MTdMekjwSSgiLK6aXR9PDDSoAtGSUS28KFcmBudC4W4="
)


@router.post("/auth/register", response_model=UserRead, status_code=201)
def register(payload: UserRegister, db: Session = Depends(get_db)):
    if db.scalar(select(User).where(User.email == payload.email)) is not None:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )
    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    stored = user.password_hash if user is not None else _DUMMY_PASSWORD_HASH
    valid = verify_password(payload.password, stored)
    if user is None or not valid:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return TokenResponse(access_token=create_access_token(user.user_id))


@router.get("/users/me", response_model=UserRead)
def read_me(user: User = Depends(require_user)):
    return user
