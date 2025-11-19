-- 005_create_instruments_and_scans.sql
-- Cria as tabelas `instrumentos` e `scans` e inclui INSERTs comentados
-- Use este arquivo para aplicar a criação das tabelas no banco. Os INSERTs estão
-- comentados para serem executados manualmente quando desejado.

BEGIN;

-- Garantir extensão pgcrypto para gen_random_uuid()
DO $$
BEGIN
    BEGIN
        CREATE EXTENSION IF NOT EXISTS pgcrypto;
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'pgcrypto extension not created: %', SQLERRM;
    END;
END$$;

-- Tabela de instrumentos
CREATE TABLE IF NOT EXISTS instrumentos (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name varchar(255) NOT NULL,
    photo varchar(1024),
    description text,
    resume varchar(1024),
    application text,
    similars varchar(1024),
    created_at timestamptz DEFAULT now()
);

-- Tabela de scans (histórico de pesquisas/consultas da câmera)
CREATE TABLE IF NOT EXISTS scans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    photo varchar(1024) NOT NULL,
    was_detected boolean NOT NULL,
    statistics jsonb,
    user_id integer REFERENCES users(id) ON DELETE SET NULL,
    photo_taken_at timestamptz,
    requested_at timestamptz DEFAULT now(),
    created_at timestamptz DEFAULT now()
);

COMMIT;

-- --------------------------------------------------
-- INSERTS IDPOMENTES: insere instrumentos se ainda não existirem
-- --------------------------------------------------
-- Bisturi
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instrumentos WHERE name = 'Bisturi') THEN
        INSERT INTO instrumentos (id, name, photo, description, resume, application, similars)
        VALUES (
            gen_random_uuid(),
            'Bisturi',
            NULL,
            'O bisturi é um dos instrumentos de diérese mais clássicos e essenciais da cirurgia. Sua lâmina extremamente afiada permite realizar incisões precisas na pele, subcutâneo e outros tecidos. É utilizado em praticamente todos os procedimentos cirúrgicos por oferecer cortes limpos, controlados e com mínimo trauma adicional.',
            'Instrumento de diérese para incisões precisas.',
            'Cirurgia geral; Cirurgia plástica; Cirurgia cardiovascular; Cirurgia ortopédica; Qualquer procedimento que exija incisão inicial ou cortes extremamente precisos.',
            'Tesoura Reta, Tesoura Curva'
        );
    END IF;
END$$;

-- Pinça de Dissecação Reta
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instrumentos WHERE name = 'Pinça de Dissecação Reta') THEN
        INSERT INTO instrumentos (id, name, photo, description, resume, application, similars)
        VALUES (
            gen_random_uuid(),
            'Pinça de Dissecação Reta',
            NULL,
            'A pinça de dissecção reta é um instrumento delicado e fundamental para manipulação e tração de tecidos. Possui um corpo alongado com pontas finas, podendo ter serrilhas ou ser totalmente lisa. É amplamente utilizada para auxiliar cortes, suturas e manobras que exigem estabilidade e precisão.',
            'Pinça para manipulação e tração de tecidos.',
            'Cirurgia geral; Cirurgia plástica; Cirurgia ginecológica; Cirurgia vascular; Procedimentos ambulatoriais.',
            'Pinça de dissecação curva'
        );
    END IF;
END$$;

-- Tesoura Curva
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instrumentos WHERE name = 'Tesoura Curva') THEN
        INSERT INTO instrumentos (id, name, photo, description, resume, application, similars)
        VALUES (
            gen_random_uuid(),
            'Tesoura Curva',
            NULL,
            'A tesoura curva é um instrumento de corte versátil, utilizado para dissecar ou cortar tecidos em áreas de difícil acesso. O formato curvo das lâminas acompanha a anatomia e facilita a visualização e alcance de estruturas profundas ou anguladas. É utilizada na dissecção romba ou afiada de tecidos, permitindo separar estruturas, cortar membranas, aponeuroses, vasos e outras camadas delicadas.',
            'Tesoura para dissecação e corte em áreas de difícil acesso.',
            'Cirurgia geral; Cirurgia ginecológica; Cirurgia plástica; Cirurgia urológica; Procedimentos que exijam alcance angular ou corte em regiões profundas.',
            'Tesoura Reta'
        );
    END IF;
END$$;

-- Tesoura Reta
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instrumentos WHERE name = 'Tesoura Reta') THEN
        INSERT INTO instrumentos (id, name, photo, description, resume, application, similars)
        VALUES (
            gen_random_uuid(),
            'Tesoura Reta',
            NULL,
            'A tesoura reta é um instrumento de corte linear, muito utilizado para incisões superficiais, cortes longos e manipulação de fios de sutura. Seu formato proporciona estabilidade e precisão em cortes diretos.',
            'Tesoura reta para cortes lineares e manipulação de suturas.',
            'Cirurgia geral; Cirurgias ambulatoriais; Suturas; Dissecções superficiais.',
            'Tesoura Curva'
        );
    END IF;
END$$;
