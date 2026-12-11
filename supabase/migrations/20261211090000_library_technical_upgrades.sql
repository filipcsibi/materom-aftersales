-- Third library section: technical upgrades. Same tables, policies and bucket as the other two.
alter type public.library_section add value if not exists 'upgrades';
