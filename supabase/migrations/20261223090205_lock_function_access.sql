-- Nobody gets function access by default
revoke execute on all functions in schema public from public, anon;

-- Logged-in users may call them (each function checks roles internally)
grant execute on all functions in schema public to authenticated;

-- The one deliberately public function
grant execute on function public.public_queue_board(uuid) to anon;

-- Future functions start closed too
alter default privileges for role postgres in schema public
  revoke execute on functions from public, anon;