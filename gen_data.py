import os

base = os.path.abspath(os.path.dirname(__file__))

path_map = {
    # Web
    "Credential Stuffing": "Web/Credential/Writeup.md",
    "Hashtag": "Web/Hashtag/Writeup.md",
    "Old Session": "Web/Old Session/Writeup.md",
    "NoFA": "Web/NoFA/Writeup.md",
    "NorthSouth": "Web/NorthSouth/Writeup.md",
    "OrderOrder": "Web/OrderOrder/Writeup.md",
    "SecretbOX": "Web/SecretbOX/Writeup.md",
    "Fool the Lockout": "Web/foolthelockout/Writeup.md",
    "SQLmap1": "Web/sqlmap1/Writeup.md",
    # Crypto
    "ClusterRSA": "crypto/ClusterRSA/writeup.md",
    "Cryptomaze": "crypto/cryptomaze/writeup (1).md",
    "Black Cobra": "crypto/black cobra/writeup.md",
    "MSSAdvance": "crypto/MSSAdvance/writeup detailler.md",
    "Nottrue": "crypto/nottrue/writeup.md",
    "Related Message": "crypto/Relatedmessage/Writeup.md",
    "SecureDot": "crypto/SecureDot/Writeup.md",
    "ShiftRegister": "crypto/ShiftRegister/writeup.md",
    "Small Trouble": "crypto/Small Trouble/writeup.md",
    # Binaire
    "Echoescape1": "biniary/Echoescape1/Writeup.md",
    "Echoescape2": "biniary/Echoescape2/Writeup.md",
    "Heap Havoc": "biniary/Heap Havoc/Writeup.md",
    "OffsetcycleV2": "biniary/OffsetcycleV2/Writeup.md",
    "OfssetCycle": "biniary/OfssetCycle/Writeup.md",
    "PizzaRouter": "biniary/PizzaRouter/Writeup.md",
    "Tea Cash": "biniary/tea cash/writeup.md",
    # Reverse
    "Autorev1": "reverse/autorev1/Writeup.md",
    "JITFP": "reverse/JITFP/Writeup.md",
    "SecurepASS": "reverse/SecurepASS/writeup.md",
    "Silent": "reverse/Silent/Writeup.md",
    "The Add": "reverse/theadd/writeup.md",
    # Blockchain
    "Access Control": "Blockchains/AccessControl/Writeup.md",
    "Front Running": "Blockchains/Front Running/Writeup.md",
    "Reentrance": "Blockchains/Reentrance/Writeup.md",
    "SmartOverflow": "Blockchains/SmartOverflow/Writeup.md",
    # Forensic
    "BinaryDigit": "forensic/BinaryDigit/Writeup.md",
    "Disko4": "forensic/Disko4/Writeup.md",
    "ForensicGit": "forensic/forensicgit/Writeup.md",
    "ForensicGit1": "forensic/forensicgit1/writeup.md",
    "ForensicGit2": "forensic/forensicgit2/Writeup.md",
    "Timeline": "forensic/timeline/Writeup.md",
    "Timeline1": "forensic/timeline1/Writeup.md",
    "Rogue Tower": "forensic/Rogue Tower/Writeup.md",
    # General Skills
    "Bytemancy2": "gENERAL sKILL/Bytemancy2/Writeup.md",
    "Bytemancy3": "gENERAL sKILL/Bytemancy3/Writeup.md",
    "Faillure": "gENERAL sKILL/Faillure/Writeup.md",
    "Multicode": "gENERAL sKILL/Multicode/writeup.md",
    "Password Profiler": "gENERAL sKILL/Password Profiler/writeup.md",
    "PrinterShare1": "gENERAL sKILL/PrinterShare1/detailler.md",
    "PrinterShare2": "gENERAL sKILL/PrinterShare2/Writeup.md",
    "Printerssshare3": "gENERAL sKILL/Printerssshare3/Writeup.md",
    "Secrets": "gENERAL sKILL/Secrets/Writeup.md",
    "SudoMakeASandwich": "gENERAL sKILL/SudoMakeASandwish/Writeup.md"
}

# build data.js

dest = os.path.join(base, 'data.js')
with open(dest, 'w', encoding='utf-8') as out:
    out.write('// generated writeup contents; do not edit manually\n')
    out.write('window.writeupContents = window.writeupContents || {};\n')

    for title, relpath in path_map.items():
        fullpath = os.path.join(base, relpath)
        if os.path.exists(fullpath):
            text = open(fullpath, encoding='utf-8').read()
        else:
            text = ''
            print('missing file', fullpath)
        # escape backticks, backslashes, and interpolation for JS template literal
        text = text.replace('\\','\\\\')            # escape backslashes first
        text = text.replace('`', '\\`')               # escape backticks
        text = text.replace('${', '\\${')             # prevent template interpolation
        out.write(f'writeupContents["{title}"] = `'+text+'`\n')

print('wrote', dest)
