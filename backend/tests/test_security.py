from app.core.security import create_access_token, decode_access_token, hash_password, verify_password


def test_password_hash_and_token_roundtrip():
    hashed = hash_password('secure-password')
    assert verify_password('secure-password', hashed)
    assert not verify_password('wrong', hashed)
    assert decode_access_token(create_access_token('42')) == '42'
