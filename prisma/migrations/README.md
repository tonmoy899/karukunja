Run `npx prisma migrate dev --name init` once to generate the initial migration from schema.prisma.
Then add the SQL in `extra_constraints.sql` (this folder) as a follow-up migration:
  npx prisma migrate dev --create-only --name constraints   # paste SQL, then run migrate dev again
