-- =====================================================================
--  005 — project entries become weekly entries
--
--  Before: each project_updates row held the project's running TOTALS.
--  Now:    each row holds only THAT WEEK's numbers (tasks done, tasks paid,
--          amount paid that week). projects.* totals = SUM of its weeks.
--  Existing rows are converted to "this row minus the row before it",
--  so every project's totals stay exactly the same.
-- =====================================================================

-- A correction week can be negative, so the columns become signed
ALTER TABLE project_updates
  MODIFY COLUMN tasks_completed INT NOT NULL COMMENT 'Tasks completed this week',
  MODIFY COLUMN tasks_paid      INT NOT NULL COMMENT 'Tasks paid this week',
  MODIFY COLUMN amount_inr      DECIMAL(12, 2) NOT NULL COMMENT 'Amount paid this week, INR',
  MODIFY COLUMN amount_usd      DECIMAL(12, 2) NULL     COMMENT 'Amount paid this week, USD';

-- Each row next to the row before it in the same project
CREATE TEMPORARY TABLE tmp_week_previous AS
SELECT cur.id,
       prev.tasks_completed AS prev_completed,
       prev.tasks_paid      AS prev_paid,
       prev.amount_inr      AS prev_inr,
       prev.amount_usd      AS prev_usd,
       prev.id              AS prev_id
FROM project_updates cur
LEFT JOIN project_updates prev
  ON prev.id = (SELECT MAX(p.id) FROM project_updates p WHERE p.project_id = cur.project_id AND p.id < cur.id);

UPDATE project_updates u
JOIN tmp_week_previous t ON t.id = u.id
SET u.tasks_completed = u.tasks_completed - COALESCE(t.prev_completed, 0),
    u.tasks_paid      = u.tasks_paid      - COALESCE(t.prev_paid, 0),
    u.amount_inr      = u.amount_inr      - COALESCE(t.prev_inr, 0),
    u.amount_usd      = CASE
                          WHEN t.prev_id IS NULL THEN u.amount_usd
                          WHEN u.amount_usd IS NULL OR t.prev_usd IS NULL THEN NULL
                          ELSE u.amount_usd - t.prev_usd
                        END;

DROP TEMPORARY TABLE tmp_week_previous;
