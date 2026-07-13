-- PostgreSQL Schema for Supabase Migration

-- 1. Create Users Table
CREATE TABLE users (
  id UUID REFERENCES auth.users NOT NULL PRIMARY KEY,
  email TEXT,
  phone_number TEXT,
  display_name TEXT,
  photo_url TEXT,
  role TEXT CHECK (role IN ('student', 'admin', 'super-admin')) DEFAULT 'student',
  registration_completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Helper function to check if user is admin (runs as security definer to avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin(user_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE id = user_id AND (role = 'admin' OR role = 'super-admin' OR role = 'super-access')
  );
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
  SELECT public.is_admin(auth.uid());
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

-- Anyone can view profiles (required for leaderboard display and to avoid policy recursion)
CREATE POLICY "Anyone can view profiles" 
ON users FOR SELECT 
USING (true);

-- Users can insert their own profile
CREATE POLICY "Users can insert own profile" 
ON users FOR INSERT 
WITH CHECK (auth.uid() = id);

-- Admins can insert any profile (such as creating other admin accounts)
CREATE POLICY "Admins can insert any profile" 
ON users FOR INSERT 
WITH CHECK (public.is_admin(auth.uid()));

-- Users can update their own profile
CREATE POLICY "Users can update own profile" 
ON users FOR UPDATE 
USING (auth.uid() = id);

-- Admins can update any profile (for role management and profile fields)
CREATE POLICY "Admins can update any profile" 
ON users FOR UPDATE 
USING (public.is_admin(auth.uid()));

-- 2. Create Exams Table
CREATE TABLE exams (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  duration INTEGER NOT NULL,
  total_marks INTEGER NOT NULL,
  is_paid BOOLEAN DEFAULT false,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE exams ENABLE ROW LEVEL SECURITY;

-- Anyone can read exams
CREATE POLICY "Anyone can view exams" 
ON exams FOR SELECT 
USING (true);

-- Only admins can insert/update/delete exams
CREATE POLICY "Admins can manage exams" 
ON exams FOR ALL 
USING (
  public.is_admin(auth.uid())
);

-- 3. Create Questions Table
CREATE TABLE questions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  exam_id UUID REFERENCES exams(id) ON DELETE CASCADE NOT NULL,
  text TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_option_index INTEGER NOT NULL,
  explanation TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

-- Only authenticated users can view questions
CREATE POLICY "Auth users can view questions" 
ON questions FOR SELECT 
TO authenticated 
USING (true);

-- Only admins can manage questions
CREATE POLICY "Admins can manage questions" 
ON questions FOR ALL
USING (
  public.is_admin(auth.uid())
);

-- 4. Create Attempts Table
CREATE TABLE attempts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES users(id) NOT NULL,
  user_name TEXT,
  user_photo_url TEXT,
  exam_id UUID REFERENCES exams(id) NOT NULL,
  exam_title TEXT NOT NULL,
  status TEXT CHECK (status IN ('in-progress', 'completed')) DEFAULT 'in-progress',
  score numeric DEFAULT 0,
  answers JSONB DEFAULT '{}'::jsonb,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  submitted_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;

-- Users can read their own attempts or if status is completed (leaderboard)
CREATE POLICY "Users can read own attempts or completed attempts" 
ON attempts FOR SELECT 
USING (auth.uid() = user_id OR status = 'completed' OR public.is_admin(auth.uid()));

-- Users can insert/update their own attempts
CREATE POLICY "Users can manage own attempts" 
ON attempts FOR ALL 
USING (auth.uid() = user_id);

-- 5. Create user_roles Table
CREATE TABLE user_roles (
  id UUID REFERENCES auth.users NOT NULL PRIMARY KEY,
  role TEXT CHECK (role IN ('student', 'admin', 'super-admin')) DEFAULT 'student',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Policies for user_roles
CREATE POLICY "Users can view own role" 
ON user_roles FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "Users can insert own role" 
ON user_roles FOR INSERT 
WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own role" 
ON user_roles FOR UPDATE 
USING (auth.uid() = id);

-- Admins can view/manage all roles
CREATE POLICY "Admins can view all roles" 
ON user_roles FOR SELECT 
USING (true);

CREATE POLICY "Admins can manage all roles" 
ON user_roles FOR ALL 
USING (public.is_admin(auth.uid()));
