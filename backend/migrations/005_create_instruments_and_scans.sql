-- 005_create_instruments_and_scans.sql
-- Create tables `instruments` and `scans` and include commented INSERTs
-- Use this file to apply table creation. INSERTs are idempotent and executed
-- via DO blocks if the rows do not exist.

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

-- Instruments table
CREATE TABLE IF NOT EXISTS instruments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    RBid integer UNIQUE,
    name varchar(255) NOT NULL,
    photo varchar(1024),
    description text,
    resume varchar(2048),
    main_functions text,
    application text,
    types text,
    blade_and_usage text,
    similars varchar(1024),
    created_at timestamptz DEFAULT now()
);

-- Tabela de scans (histórico de pesquisas/consultas da câmera)
CREATE TABLE IF NOT EXISTS scans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    photo varchar(1024) NOT NULL,
    was_detected boolean NOT NULL,
    statistics jsonb,
    result_label text,
    result_confidence double precision,
    user_id integer REFERENCES users(id) ON DELETE SET NULL,
    photo_taken_at timestamptz,
    requested_at timestamptz DEFAULT now(),
    created_at timestamptz DEFAULT now()
);

COMMIT;

-- --------------------------------------------------
-- INSERTS: insert instruments if they do not exist
-- --------------------------------------------------

-- Bisturi
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instruments WHERE name = 'Bisturi') THEN
        INSERT INTO instruments (id, name, photo, description, resume, main_functions, application, types, blade_and_usage, similars)
        VALUES (
            gen_random_uuid(),
            'Bisturi',
            NULL,
            'O bisturi é essencial para incisões iniciais, dissecções superficiais e cortes que exigem alta precisão. Existem cabos de diferentes tamanhos (como nº 3 e nº 4) e lâminas variadas (como 10, 11, 12 e 15), cada uma indicada para tipos específicos de corte. Suas aplicações incluem cirurgias gerais, plásticas, dermatológicas e procedimentos ambulatoriais.',
            'Instrumento de diérese para incisões precisas.',
            'Realizar cortes limpos, controlados e precisos para acessar estruturas internas com o mínimo de trauma tecidual.',
            'Cirurgia geral; Cirurgia plástica; Cirurgia cardiovascular; Cirurgia ortopédica; Qualquer procedimento que exija incisão inicial ou cortes extremamente precisos.',
            NULL,
            'As lâminas variam em formato, curvatura e ângulo, permitindo cortes delicados, perfurações ou deslizamentos precisos. O uso correto envolve firmeza no cabo, ângulo adequado e troca frequente da lâmina.',
            'Tesoura Reta, Tesoura Curva'
        );
    END IF;
END$$;

-- Pinça de Dissecação Reta
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instruments WHERE name = 'Pinça de Dissecação Reta') THEN
        INSERT INTO instruments (id, name, photo, description, resume, main_functions, application, types, blade_and_usage, similars)
        VALUES (
            gen_random_uuid(),
            'Pinça de Dissecação Reta',
            NULL,
            'Existem versões com e sem dente. As com dente são usadas para maior firmeza em pele e tecidos firmes; as sem dente evitam lesões em tecidos delicados. É amplamente utilizada em cirurgias gerais, plásticas, ginecológicas, suturas e manipulação de materiais.',
            'Pinça para manipulação e tração de tecidos.',
            'Manter firmeza e precisão ao segurar, afastar, estabilizar e manipular tecidos delicados durante o ato cirúrgico.',
            'Cirurgia geral; Cirurgia plástica; Cirurgia ginecológica; Cirurgia vascular; Procedimentos ambulatoriais.',
            NULL,
            'A ponta fina e alinhada permite pinçar estruturas delicadas. A versão reta oferece precisão para movimentos lineares e manipulação superficial.',
            'Pinça de dissecação curva'
        );
    END IF;
END$$;

-- Tesoura Curva
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instruments WHERE name = 'Tesoura Curva') THEN
        INSERT INTO instruments (id, name, photo, description, resume, main_functions, application, types, blade_and_usage, similars)
        VALUES (
            gen_random_uuid(),
            'Tesoura Curva',
            NULL,
            'Disponível em diversos tamanhos e modelos, desde versões delicadas até robustas. Utilizada em cirurgia geral, ginecológica, plástica e procedimentos que exigem acesso profundo.',
            'Tesoura para dissecação e corte em áreas de difícil acesso.',
            'Realizar dissecção romba e cortes precisos em áreas de difícil acesso, seguindo planos anatômicos.',
            'Cirurgia geral; Cirurgia ginecológica; Cirurgia plástica; Cirurgia urológica; Procedimentos que exijam alcance angular ou corte em regiões profundas.',
            NULL,
            'As lâminas curvas facilitam cortes suaves em regiões profundas. Ideal para seguir a anatomia natural dos tecidos durante a dissecção.',
            'Tesoura Reta'
        );
    END IF;
END$$;

-- Tesoura Reta
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM instruments WHERE name = 'Tesoura Reta') THEN
        INSERT INTO instruments (id, name, photo, description, resume, main_functions, application, types, blade_and_usage, similars)
        VALUES (
            gen_random_uuid(),
            'Tesoura Reta',
            NULL,
            'Existem modelos delicados e robustos com diferentes tamanhos e lâminas. Utilizada em incisões superficiais, corte de fios, curativos e procedimentos que exigem precisão linear.',
            'Tesoura reta para cortes lineares e manipulação de suturas.',
            'Realizar cortes diretos e superficiais com precisão, além de cortar fios de sutura e materiais de curativo.',
            'Cirurgia geral; Cirurgias ambulatoriais; Suturas; Dissecções superficiais.',
            NULL,
            'As lâminas retas proporcionam cortes firmes e lineares, ideais para áreas superficiais onde não há necessidade de curvas anatômicas.',
            'Tesoura Curva'
        );
    END IF;
END$$;