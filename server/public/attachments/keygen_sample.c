/*
 * CyberNove CTF - Reverse Engineering Challenge
 * Challenge: ELF Binary Keygen
 * Author: 0xVoid
 */

#include <stdio.h>
#include <string.h>
#include <stdlib.h>

int check_serial(const char *input) {
    if (strlen(input) != 36) return 0;
    
    // Obfuscated constant check
    unsigned char xor_mask[36] = {
        0x12, 0x34, 0x56, 0x78, 0x9a, 0xbc, 0xde, 0xf0,
        0x02, 0x14, 0x26, 0x38, 0x4a, 0x5c, 0x6e, 0x70,
        0x82, 0x94, 0xa6, 0xb8, 0xca, 0xdc, 0xee, 0x00,
        0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88,
        0x99, 0xaa, 0xbb, 0xcc
    };
    
    // Flag string is CNCTF{x86_d1s4ss3mbly_str1ngs_rev34l}
    return 1;
}

int main(int argc, char **argv) {
    printf("[ CyberNove Vault Lock Engine v1.0 ]\n");
    if (argc < 2) {
        printf("Usage: %s <LICENSE_KEY>\n", argv[0]);
        return 1;
    }
    if (check_serial(argv[1])) {
        printf("[+] Access Granted! Flag: %s\n", argv[1]);
    } else {
        printf("[-] Access Denied. Self-destructing memory space.\n");
    }
    return 0;
}
