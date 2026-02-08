-- form_configs table
CREATE TABLE IF NOT EXISTS form_configs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  name TEXT NOT NULL,
  fields JSONB NOT NULL,
  is_active BOOLEAN DEFAULT true
);

-- Add new columns to registrations table
ALTER TABLE registrations 
ADD COLUMN IF NOT EXISTS config_id UUID REFERENCES form_configs(id),
ADD COLUMN IF NOT EXISTS school_id_card_url TEXT;

-- Enable RLS on form_configs
ALTER TABLE form_configs ENABLE ROW LEVEL SECURITY;

-- RLS policies for form_configs
CREATE POLICY "Allow anonymous read active configs" ON form_configs
  FOR SELECT USING (is_active = true);

CREATE POLICY "Allow all insert" ON form_configs
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow all update" ON form_configs
  FOR UPDATE USING (true);

-- Create storage bucket for documents (run in Storage if not exists)-- Go to Storage > New bucket > name: kyc-documents > Public: checke
