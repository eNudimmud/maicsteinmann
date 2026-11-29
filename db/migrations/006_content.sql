CREATE TABLE content_pages (
 slug text PRIMARY KEY,
 eyebrow text NOT NULL DEFAULT '',
 title text NOT NULL,
 lede text NOT NULL DEFAULT '',
 body text NOT NULL DEFAULT '',
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE faq_entries (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 question text NOT NULL,
 answer text NOT NULL,
 position integer NOT NULL CHECK (position BETWEEN 1 AND 99),
 published boolean NOT NULL DEFAULT true,
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE journal_posts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 slug text UNIQUE NOT NULL,
 title text NOT NULL,
 excerpt text NOT NULL DEFAULT '',
 body text NOT NULL DEFAULT '',
 image text NOT NULL DEFAULT '',
 published_at timestamptz,
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE booking_settings ADD COLUMN phone text NOT NULL DEFAULT '078 853 86 78';
ALTER TABLE booking_settings ADD COLUMN practitioner_email text NOT NULL DEFAULT '';
ALTER TABLE booking_settings ADD COLUMN cancellation_notice text NOT NULL DEFAULT 'Pour annuler ou déplacer, prévenez-moi au moins 24 heures ouvrables à l’avance.';
INSERT INTO content_pages (slug, eyebrow, title, lede, body) VALUES
('home', 'Shiatsu · La Sarraz', 'Retrouver l’équilibre.', 'Je vous reçois une heure, habillé, sur un futon.', ''),
('seance', 'La séance', E'Une heure,\nhabillé, au sol.', '60 minutes. 120 francs. Un t-shirt et un pantalon souple suffisent.', $seance$Pratique manuelle venue du Japon. Shiatsu signifie pression des doigts. La séance tient en trois temps : l’écoute, le soin, puis un moment au calme.

Je travaille habillé, sur un futon, par pressions, mobilisations et étirements.$seance$),
('a-propos', 'À propos', 'Mon parcours', E'Maïc Steinmann. Cabinet à La Sarraz.\n\nThérapeute diplômé Iokai Shiatsu Suisse. Agréé RME.', $propos$En 2019, j’ai commencé une formation à l’école Iokaï, dans l’enseignement de Kasunori Sasaki, au sein d’une lignée de l’enseignement japonais.

Quatre ans et demi, surtout au contact des personnes. C’est là que le toucher est devenu précis.

En 2024, j’ai ouvert le cabinet à La Sarraz, pour recevoir une personne à la fois, dans le temps d’une séance.$propos$);
INSERT INTO faq_entries (question, answer, position) VALUES
('Comment se règle la séance ?', 'Chaque séance se paie sur place, à la fin. En espèces ou par Twint. Je ne fais pas d’échéancier ni de bulletin de versement QR.', 1),
('Que se passe-t-il si j’arrive en retard ou si j’oublie ?', $faq2$Un retard raccourcit votre séance : ce temps n’est pas reporté sur la personne suivante, et le tarif reste le même.

Si vous oubliez le rendez-vous, il est facturé. Ce temps vous était réservé.$faq2$, 2),
('Comment annuler ou déplacer ?', 'Au moins 24 heures ouvrables à l’avance. En deçà, la séance est facturée. Vous pouvez m’appeler, m’écrire un SMS ou un e-mail.', 3),
('Les assurances complémentaires remboursent-elles ?', $faq4$Je suis reconnu par le label RME. Un justificatif peut vous être remis.

Vérifiez avant la séance que votre contrat couvre la méthode et le thérapeute. Si l’assurance ne rembourse pas, le règlement reste dû.$faq4$, 4),
('Combien de séances ?', 'Cela change d’une personne à l’autre. Nous en parlons ensemble, sans nombre imposé.', 5),
('Comment venir au cabinet ?', $faq6$En Condémine 17, 1315 La Sarraz. Traversez la cour : la porte en bois est au fond à gauche.

Des places de parc sont gratuites devant les bâtiments.$faq6$, 6);
INSERT INTO journal_posts (slug, title, excerpt, body, image, published_at) VALUES (
 'le-shiatsu-a-la-sarraz',
 'Le Shiatsu à La Sarraz',
 'Ce que je pratique au cabinet : une pression des doigts, habillé, sur un futon, après un temps d’écoute.',
 $post$Shiatsu signifie pression des doigts. Je le pratique dans mon cabinet, à La Sarraz.

La rencontre commence par un temps d’écoute. Le soin se fait habillé, sur un futon. La séance publiée au cabinet dure une heure.

Je me suis formé à l’école Iokaï. La méthode Iokaï vient de l’enseignement de Shizuto Masunaga.

Je suis agréé RME. Le remboursement par une assurance complémentaire dépend du contrat : il faut le vérifier avant de venir.$post$,
 '/media/seance-dos.webp',
 '2025-01-13T08:00:00Z'
);
ALTER TABLE admin_audit_log DROP CONSTRAINT admin_audit_log_action_check;
ALTER TABLE admin_audit_log ADD CONSTRAINT admin_audit_log_action_check CHECK (action IN (
 'login_failure', 'login_rate_limited', 'login_password_ok', 'mfa_failure', 'mfa_success', 'mfa_enrolled',
 'recovery_codes_acknowledged', 'recovery_code_used', 'logout', 'sessions_revoked',
 'appointment_cancelled', 'service_updated', 'schedule_updated', 'content_updated'
));
