-- Apply only to newly provisioned Code Names production schema, after 005–008 and creation of dedicated runtime role.
-- No permissions on existing public app tables are added to the runtime role.
BEGIN;
CREATE FUNCTION codenames.authenticate_session(session_digest text)
RETURNS TABLE(id uuid,name text)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog
AS $$
 SELECT u.id,u.display_name::text
 FROM public.app_sessions s JOIN public.app_users u ON u.id=s.user_id
 WHERE s.token_hash=session_digest AND s.expires_at>clock_timestamp() AND NOT u.disabled
 LIMIT 1
$$;
REVOKE ALL ON FUNCTION codenames.authenticate_session(text) FROM PUBLIC;
GRANT USAGE ON SCHEMA codenames TO baleshhaa_cn_runtime;
GRANT EXECUTE ON FUNCTION codenames.authenticate_session(text) TO baleshhaa_cn_runtime;
GRANT SELECT ON codenames.words,codenames.rooms,codenames.members,codenames.commands,codenames.rate_limits TO baleshhaa_cn_runtime;
GRANT INSERT, UPDATE ON codenames.rooms,codenames.members,codenames.rate_limits TO baleshhaa_cn_runtime;
GRANT INSERT ON codenames.commands TO baleshhaa_cn_runtime;
CREATE POLICY cn_runtime_words_read ON codenames.words FOR SELECT TO baleshhaa_cn_runtime USING (true);
CREATE POLICY cn_runtime_rooms ON codenames.rooms FOR ALL TO baleshhaa_cn_runtime USING (true) WITH CHECK (true);
CREATE POLICY cn_runtime_members ON codenames.members FOR ALL TO baleshhaa_cn_runtime USING (true) WITH CHECK (true);
CREATE POLICY cn_runtime_commands ON codenames.commands FOR ALL TO baleshhaa_cn_runtime USING (true) WITH CHECK (true);
CREATE POLICY cn_runtime_rate ON codenames.rate_limits FOR ALL TO baleshhaa_cn_runtime USING (true) WITH CHECK (true);
COMMIT;
