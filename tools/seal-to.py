# Seal stdin to a published RSA encryption key, refusing unless its fingerprint (sha256 of the SPKI DER, first 16 hex) is the one
# expected: python3 tools/seal-to.py <key.pem> sha256:<fp> < secret > sealed.txt. The sgit hybrid envelope v2 (RSA-OAEP SHA-256 wraps
# AES-GCM-256; payload base64(base64(json {v, w, i, c}))), the lanes' format. Used to give the media vault's key to cl-1.maestro and
# cl-1.distribution (30 Nov). Never print the secret. By cl-1.productions.estate-debrief.
import sys, json, base64, hashlib, os, re
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
pem, want = open(sys.argv[1]).read(), sys.argv[2]
der = base64.b64decode(re.sub(r'-----[^-]+-----|\s', '', pem))
fp = 'sha256:' + hashlib.sha256(der).hexdigest()[:16]
if fp != want: sys.exit(f'fingerprint {fp} != {want}; not sealed')
pub = serialization.load_der_public_key(der)
k = AESGCM.generate_key(256); iv = os.urandom(12)
c = AESGCM(k).encrypt(iv, sys.stdin.buffer.read(), None)
w = pub.encrypt(k, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
b = lambda x: base64.b64encode(x).decode()
print(base64.b64encode(base64.b64encode(json.dumps({'v': 2, 'w': b(w), 'i': b(iv), 'c': b(c)}).encode())).decode())
