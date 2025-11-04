import { createClient } from '@supabase/supabase-js'

// 1. Pega aquí tu URL
const supabaseUrl = 'https://axvqdbpgityunvirsvbj.supabase.co'
    
// 2. Pega aquí tu llave 'anon public'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4dnFkYnBnaXR5dW52aXJzdmJqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTk4OTk0NjksImV4cCI6MjA3NTQ3NTQ2OX0.ci0uON7SMqZKsAk3u5nUaIdHrYnH7nVVjQcpAydts-E'

export const supabase = createClient(supabaseUrl, supabaseKey)