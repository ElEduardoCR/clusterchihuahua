-- Bitácoras de solo-inserción.
--
-- `audit_logs`, `asset_access_logs` y `nda_acceptance_events` son la evidencia
-- que sostiene, ante un tribunal, que se adoptaron "medidas razonables" de
-- confidencialidad (art. 163 LFPPI). Una bitácora que se puede editar deja de
-- ser prueba, así que el motor rechaza cualquier UPDATE o DELETE sobre ellas.
--
-- Se implementa con trigger y no con REVOKE porque la aplicación se conecta con
-- un rol privilegiado: un REVOKE no lo alcanzaría, un trigger sí.
--
-- `nda_acceptances` NO se incluye: necesita UPDATE legítimo para escribir el
-- sello de evidencia al firmar y para registrar una revocación.
--
-- CONSECUENCIA BUSCADA: como estas tablas cuelgan de sus padres con ON DELETE
-- CASCADE, borrar una solicitud, un adjunto o un taller que ya tenga bitácora
-- también falla. Es deliberado: no se debe poder borrar el rastro borrando el
-- expediente. Si alguna vez hace falta purgar de verdad (datos de prueba, por
-- ejemplo), es un acto consciente y auditable:
--
--   ALTER TABLE "asset_access_logs" DISABLE TRIGGER asset_access_logs_append_only;
--   -- ... borrado ...
--   ALTER TABLE "asset_access_logs" ENABLE TRIGGER asset_access_logs_append_only;

CREATE OR REPLACE FUNCTION prevenir_modificacion_bitacora()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION
        'La tabla % es de solo inserción: es evidencia y no admite %.',
        TG_TABLE_NAME, TG_OP
        USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_logs_append_only
    BEFORE UPDATE OR DELETE ON "audit_logs"
    FOR EACH ROW EXECUTE FUNCTION prevenir_modificacion_bitacora();

CREATE TRIGGER asset_access_logs_append_only
    BEFORE UPDATE OR DELETE ON "asset_access_logs"
    FOR EACH ROW EXECUTE FUNCTION prevenir_modificacion_bitacora();

CREATE TRIGGER nda_acceptance_events_append_only
    BEFORE UPDATE OR DELETE ON "nda_acceptance_events"
    FOR EACH ROW EXECUTE FUNCTION prevenir_modificacion_bitacora();
