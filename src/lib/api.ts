import { demoApi } from './api-demo';
import { supabaseApi } from './api-supabase';
import type { Api } from './types';

let instance: Api | null = null;

/** The app's backend: Supabase when keys are configured, otherwise the in-browser demo. Client-side only. */
export function api(): Api {
  if (!instance) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    instance = url && key ? supabaseApi(url, key) : demoApi();
  }
  return instance;
}
