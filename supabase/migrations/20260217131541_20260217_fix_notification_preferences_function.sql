/*
  # Fix Notification Preferences Function
  
  The create_default_notification_preferences trigger function was using incorrect column names.
  This migration fixes the function to use the correct column names:
  - enable_popup (instead of prefer_popup)
  - enable_email (instead of prefer_email)  
  - enable_whatsapp (instead of prefer_whatsapp)
*/

CREATE OR REPLACE FUNCTION public.create_default_notification_preferences()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
BEGIN
  INSERT INTO public.notification_preferences (
    member_id,
    enable_popup,
    enable_email,
    enable_whatsapp,
    popup_position
  ) VALUES (
    NEW.id,
    true,
    true,
    false,
    'top-right'
  );
  RETURN NEW;
END;
$$;
