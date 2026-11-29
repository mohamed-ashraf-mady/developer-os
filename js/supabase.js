import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://cswkfhyzcuaotprktmzt.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_LlH1vhSiVwfhampvhrLGDw_cz5H36a3";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

