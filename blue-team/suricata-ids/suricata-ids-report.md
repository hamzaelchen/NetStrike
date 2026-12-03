# Jour 4 — Détection d'intrusion avec Suricata (IDS)

**Date :** 3 décembre 2026
**Cible :** NetStrike-Target (Ubuntu 26.04, 192.168.56.20)
**Capteur IDS :** Suricata 8.0.3, installé sur NetStrike-Target
**Attaquant :** NetStrike-Kali (192.168.56.10)
**Scope :** Lab isolé `netstrike-lab` (réseau host-only `192.168.56.0/24`)

## Objectif

Mettre en place une sonde de détection d'intrusion (Suricata, mode IDS) sur la machine cible du lab NetStrike, puis rejouer les attaques déjà menées au Jour 3 (scan Nmap, brute force SSH, injection SQL) afin de vérifier qu'elles sont détectées et de comprendre le fonctionnement des règles de détection.

## Installation de Suricata

Le Target étant isolé (pas d'accès internet), une carte réseau NAT a été ajoutée temporairement à la VM pour permettre l'installation via `apt`, puis retirée une fois l'installation terminée.

```bash
sudo apt update
sudo apt install -y suricata
```

Suricata 8.0.3 installé avec succès, démarré comme service systemd.

## Configuration

Deux paramètres clés ont été modifiés dans `/etc/suricata/suricata.yaml` :

- **Interface de capture** : `ens33` (l'interface réseau du lab, en mode af-packet)
- **HOME_NET** : réseau à protéger

### Règles de détection téléchargées

```bash
sudo suricata-update
```

Jeu de règles **Emerging Threats Open** téléchargé et chargé : 69 611 règles au total, 53 634 activées.

### Service démarré

```bash
sudo systemctl start suricata
sudo systemctl status suricata
```

![Suricata actif](img/suricata-service-active.png)
*Service Suricata actif, tournant en mode af-packet sur l'interface ens33, logs générés dans /var/log/suricata/ (eve.json, fast.log, stats.log).*

## Problème rencontré : portée de HOME_NET

**Premier essai** : `HOME_NET` configuré sur tout le sous-réseau du lab (`192.168.56.0/24`), incluant à la fois la cible et l'attaquant.

**Résultat** : le scan Nmap a bien été détecté, mais **aucune alerte de brute force SSH** ne se déclenchait malgré plus d'une heure d'attaque Hydra active.

**Cause identifiée** : en inspectant la règle concernée dans le ruleset ET Open :

```
alert ssh $EXTERNAL_NET any -> $HOME_NET any (msg:"ET SCAN LibSSH Based Frequent SSH
Connections Likely BruteForce"; ... threshold: type both, count 5, seconds 30,
track by_src; ...)
```

Cette règle ne se déclenche que si le trafic provient de `$EXTERNAL_NET` (défini par défaut comme `!$HOME_NET`, c'est-à-dire "tout ce qui n'est pas dans HOME_NET"). Or avec `HOME_NET = 192.168.56.0/24`, la machine attaquante (Kali, `192.168.56.10`) faisait elle-même partie de `HOME_NET` — elle n'était donc jamais considérée comme "externe", et la règle ne pouvait jamais matcher.

**Correction appliquée** : restreindre `HOME_NET` à la seule machine à protéger (le Target), et non plus tout le sous-réseau :

```
HOME_NET: "[192.168.56.20/32]"
```

Avec cette correction, Kali devient mécaniquement "externe" par rapport au Target, ce qui correspond au modèle de menace réel (un attaquant distinct de l'actif protégé).

![Correction HOME_NET](img/homenet-fix-config.png)
*HOME_NET restreint à l'adresse unique du serveur protégé (192.168.56.20/32), conformément au principe que HOME_NET doit représenter "ce qu'on protège", pas l'ensemble du réseau y compris l'attaquant.*

**Leçon retenue** : dans un IDS, `HOME_NET` doit désigner les actifs à protéger, pas l'ensemble de la plage réseau. Une mauvaise définition de cette variable peut rendre silencieusement inopérantes des règles entières pensées pour détecter un attaquant externe — un piège classique en environnement de lab où attaquant et cible partagent le même sous-réseau.

## Attaques rejouées et détections obtenues

### 1. Scan Nmap (`nmap -sV -A 192.168.56.20`)

```
ET SCAN Possible Nmap User-Agent Observed [Classification: Web Application Attack] [Priority: 1]
192.168.56.10 -> 192.168.56.20:80
```

![Détection Nmap](img/nmap-detection-alert.png)
*Suricata identifie la signature caractéristique du User-Agent HTTP utilisé par le moteur de détection de service de Nmap.*

### 2. Brute force SSH (`hydra -l labadmin -P rockyou.txt ssh://192.168.56.20`)

Après correction de `HOME_NET`, une courte salve Hydra (`-t 4`, ~30 secondes) a immédiatement déclenché :

```
ET SCAN LibSSH Based Frequent SSH Connections Likely BruteForce Attack
[Classification: Attempted Administrator Privilege Gain] [Priority: 1]
192.168.56.10 -> 192.168.56.20:22
```

Des alertes complémentaires de bas niveau (`SURICATA SSH invalid banner`, `Applayer Detect protocol only one direction`) ont également été loguées en continu pendant l'attaque, révélant les nombreuses poignées de main SSH incomplètes caractéristiques d'un outil de brute force.

![Détection brute force SSH](img/bruteforce-detection-alert.png)
*Règle de seuil (threshold: 5 connexions en 30 secondes depuis la même source) déclenchée par le trafic Hydra.*

### 3. Injection SQL (DVWA, niveau Low, payload UNION SELECT)

```
ET WEB_SERVER SELECT USER SQL Injection Attempt in URI
192.168.56.10 -> 192.168.56.20:80
```

![Détection injection SQL](img/sqli-detection-alert.png)
*Le payload `UNION SELECT user, password FROM users-- -` transmis dans l'URL est reconnu par une règle de détection de mots-clés SQL dans les requêtes web.*

## Synthèse des détections

| Attaque | Règle déclenchée | Priorité |
|---|---|---|
| Scan Nmap | ET SCAN Possible Nmap User-Agent Observed | 1 |
| Brute force SSH (Hydra) | ET SCAN LibSSH Based Frequent SSH Connections Likely BruteForce Attack | 1 |
| Injection SQL (UNION SELECT) | ET WEB_SERVER SELECT USER SQL Injection Attempt in URI | — |

## Recommandations

- En environnement réel, définir `HOME_NET` avec précision (actifs à protéger uniquement) et valider les règles avec un trafic de test avant mise en production.
- Les alertes `Priority: 1` (Nmap, brute force SSH) justifieraient une réponse automatisée (ex. blocage IP via un pare-feu intégré ou une règle `drop` en mode IPS).
- Envisager l'ajout de règles locales personnalisées pour renforcer la détection spécifique à DVWA (actuellement couverte par les règles génériques ET WEB_SERVER).
- Combiner Suricata avec un SIEM (ex. Wazuh) pour centraliser et corréler les alertes avec les logs applicatifs (Apache, auth.log), prolongeant l'approche déjà utilisée manuellement au Jour 3.

## Conclusion

L'installation et la configuration de Suricata ont permis de détecter avec succès les trois classes d'attaques menées lors du Jour 3 (reconnaissance, brute force, injection SQL), après correction d'une erreur de configuration initiale sur la portée de `HOME_NET`. Cette étape illustre concrètement le passage d'une posture purement offensive (Jours 1-3) à une posture de détection (Blue Team), complétant l'approche Purple Team du projet NetStrike.
