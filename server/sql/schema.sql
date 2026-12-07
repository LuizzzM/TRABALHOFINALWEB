-- ===== Tom Music: compras de planos =====
-- Iteradores "plano+numero" (basico1, premium1, pro1 ...)
CREATE SEQUENCE IF NOT EXISTS seq_plano_basico;
CREATE SEQUENCE IF NOT EXISTS seq_plano_premium;
CREATE SEQUENCE IF NOT EXISTS seq_plano_pro;

CREATE TABLE IF NOT EXISTS plano_basico (
  id_compra        TEXT PRIMARY KEY DEFAULT ('basico' || nextval('seq_plano_basico')),
  usuario          TEXT NOT NULL,
  metodo_pagamento TEXT NOT NULL CHECK (metodo_pagamento IN ('credito','debito','boleto','pix')),
  valor            NUMERIC(10,2) NOT NULL DEFAULT 79.90,
  checksum         TEXT NOT NULL,
  criado_em        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS plano_premium (
  id_compra        TEXT PRIMARY KEY DEFAULT ('premium' || nextval('seq_plano_premium')),
  usuario          TEXT NOT NULL,
  metodo_pagamento TEXT NOT NULL CHECK (metodo_pagamento IN ('credito','debito','boleto','pix')),
  valor            NUMERIC(10,2) NOT NULL DEFAULT 149.90,
  checksum         TEXT NOT NULL,
  criado_em        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS plano_pro (
  id_compra        TEXT PRIMARY KEY DEFAULT ('pro' || nextval('seq_plano_pro')),
  usuario          TEXT NOT NULL,
  metodo_pagamento TEXT NOT NULL CHECK (metodo_pagamento IN ('credito','debito','boleto','pix')),
  valor            NUMERIC(10,2) NOT NULL DEFAULT 399.00,
  checksum         TEXT NOT NULL,
  criado_em        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Relação 1:1 — cada compra tem exatamente uma verificação (id_compra é PK e único)
CREATE TABLE IF NOT EXISTS verificacao (
  id_compra    TEXT PRIMARY KEY,
  usuario      TEXT NOT NULL,
  nome_produto TEXT NOT NULL,
  confirmado   BOOLEAN NOT NULL DEFAULT FALSE,   -- TRUE = confirmado | FALSE = não confirmado
  confirmado_em TIMESTAMPTZ
);

-- Trigger de recebimento do pagamento: ao inserir uma compra, cria a verificação "não confirmado"
CREATE OR REPLACE FUNCTION fn_receber_pagamento() RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO verificacao (id_compra, usuario, nome_produto, confirmado)
  VALUES (NEW.id_compra, NEW.usuario, TG_ARGV[0], FALSE);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_receber_basico  ON plano_basico;
DROP TRIGGER IF EXISTS trg_receber_premium ON plano_premium;
DROP TRIGGER IF EXISTS trg_receber_pro     ON plano_pro;
CREATE TRIGGER trg_receber_basico  AFTER INSERT ON plano_basico  FOR EACH ROW EXECUTE FUNCTION fn_receber_pagamento('Plano Básico');
CREATE TRIGGER trg_receber_premium AFTER INSERT ON plano_premium FOR EACH ROW EXECUTE FUNCTION fn_receber_pagamento('Plano Premium');
CREATE TRIGGER trg_receber_pro     AFTER INSERT ON plano_pro     FOR EACH ROW EXECUTE FUNCTION fn_receber_pagamento('Plano Pro');
