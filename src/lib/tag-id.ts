import { z } from "zod";

// Tags created in the admin get a cuid, but the seeded events and collections were given
// readable ids like `tag_event_weddings`, so both shapes are real and must both be accepted.
// Membership is still checked against the database wherever an id is used.
export const tagIdSchema = z.string().cuid().or(z.string().regex(/^tag_[a-z_]+$/));
