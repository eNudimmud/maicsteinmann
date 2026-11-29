# Sauvegardes

Aucune sauvegarde de production n’a été lancée depuis cette branche.

`scripts/backup.mjs` appelle `pg_dump` (format custom, sans propriétaire) puis chiffre le flux avec GnuPG en AES-256. La phrase de passe est `BACKUP_KEY`, au moins 16 caractères, jamais écrite dans le dépôt. Le fichier s’appelle `cabinet-<horodatage>.dump.gpg`.

La rotation conserve :

- les copies des 7 derniers jours ;
- la plus récente de chacune des 4 dernières semaines ;
- la plus récente de chacun des 6 derniers mois.

Le reste est effacé. `BACKUP_DIR` est le dossier (par défaut `backups/`).

Restauration dans une base vide, le nom ne contenant que des lettres minuscules, des chiffres et des soulignés :

```bash
BACKUP_KEY=… node -e "import { restoreBackup } from './scripts/backup.mjs'; await restoreBackup({ file: 'backups/cabinet-….dump.gpg', database: 'cabinet_restaure' })"
```

La copie de travail utilise les variables `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` et `PGDATABASE`. Les binaires attendus sont ceux de PostgreSQL 17 (`PG_DUMP`, `PG_RESTORE`, `PSQL`).

Le test `an encrypted dump restores into an empty database` crée une base, y écrit une ligne, chiffre la sauvegarde, supprime la base, la recrée vide et vérifie la ligne.
