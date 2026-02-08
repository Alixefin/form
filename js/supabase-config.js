// Supabase Configuration
const SUPABASE_URL = 'https://sfdksuwrjskneewusjds.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNmZGtzdXdyanNrbmVld3VzamRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA0ODMwOTAsImV4cCI6MjA4NjA1OTA5MH0.HbQMBgSITCKS3pmFkmk8v45vrUKzqkcEFHZoJho3XOg';

// Initialize Supabase client - use _supabase to avoid conflict with CDN's window.supabase
const _supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
