
-- Storage: drop overly permissive SELECT policy
DROP POLICY IF EXISTS "Users can view documents based on role" ON storage.objects;

-- Add role-scoped SELECT policies for HR and developers based on document category
CREATE POLICY "HR can read hr/general stored documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'documents'
  AND has_role(auth.uid(), 'hr'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.documents d
    WHERE d.file_path = storage.objects.name
      AND d.category IN ('hr'::doc_category, 'general'::doc_category)
  )
);

CREATE POLICY "Developers can read technical/general stored documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'documents'
  AND has_role(auth.uid(), 'developer'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.documents d
    WHERE d.file_path = storage.objects.name
      AND d.category IN ('technical'::doc_category, 'general'::doc_category)
  )
);

CREATE POLICY "Users can read general stored documents"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'documents'
  AND has_role(auth.uid(), 'user'::app_role)
  AND EXISTS (
    SELECT 1 FROM public.documents d
    WHERE d.file_path = storage.objects.name
      AND d.category = 'general'::doc_category
  )
);

-- user_roles: consolidate write policies and prevent self-role assignment
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Non-admins cannot insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Non-admins cannot update roles" ON public.user_roles;
DROP POLICY IF EXISTS "Non-admins cannot delete roles" ON public.user_roles;

CREATE POLICY "Admins can insert roles"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update roles"
ON public.user_roles FOR UPDATE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete roles"
ON public.user_roles FOR DELETE TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Restrictive policy: nobody (including admins) may modify their own role rows via API
CREATE POLICY "No self role modification - insert"
ON public.user_roles AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (user_id <> auth.uid());

CREATE POLICY "No self role modification - update"
ON public.user_roles AS RESTRICTIVE FOR UPDATE TO authenticated
USING (user_id <> auth.uid())
WITH CHECK (user_id <> auth.uid());

CREATE POLICY "No self role modification - delete"
ON public.user_roles AS RESTRICTIVE FOR DELETE TO authenticated
USING (user_id <> auth.uid());
