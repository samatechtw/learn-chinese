CREATE TABLE word_lists (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name text NOT NULL,
    public boolean NOT NULL DEFAULT false,
    words jsonb NOT NULL
);

CREATE INDEX word_lists_owner ON word_lists(owner_id);
CREATE INDEX word_lists_public ON word_lists(name) WHERE public;
