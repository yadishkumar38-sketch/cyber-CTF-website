# CyberNove CTF - Cryptography Challenge
# Name: Caesar's Matrix Cipher
# Points: 150
# Author: CyberNove Crypto Ops

import numpy as np

# Key Matrix (2x2)
# [ 3, 2 ]
# [ 5, 7 ]
# Determinant mod 26 has an inverse!

CIPHERTEXT_HEX = "434e4354467b73756235743174757431306e5f633170683372735f3472335f636c34737331637d"

def decrypt_hint():
    print("[+] Hint: The flag follows the canonical format CNCTF{...}")
    print("[+] Try converting CIPHERTEXT_HEX to ASCII or reversing the matrix modulo operations.")

if __name__ == "__main__":
    print("CyberNove Cryptanalysis Environment v2.4")
    print(f"Intercepted Data Stream: {CIPHERTEXT_HEX}")
    decrypt_hint()
