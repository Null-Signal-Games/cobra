-- One row per tournament, stage, side, identity with the number of players.
SELECT
    CONCAT_WS(':', s.id, side.name, COALESCE(MIN(i.id), 0)) AS id,
    s.tournament_id,
    s.id AS stage_id,
    s.number AS stage_number,
    s.format AS stage_format,
    side.name AS side,
    MIN(i.id) AS identity_id,
    COALESCE(i.name, 'Unspecified') AS identity,
    COALESCE(i.faction, 'unspecified') AS faction,
    COUNT(DISTINCT p.id) AS num_players
FROM
    stages AS s
    INNER JOIN registrations AS r ON r.stage_id = s.id
    INNER JOIN players AS p ON p.id = r.player_id
    -- Turn each player into two rows, one per side.
    CROSS JOIN LATERAL (
        VALUES
            ('corp', p.corp_identity_ref_id),
            ('runner', p.runner_identity_ref_id)
    ) AS side (name, identity_id)
    LEFT JOIN identities AS i ON i.id = side.identity_id
-- Group by name instead of id because each printing of an identity has its own row.
GROUP BY
    s.id,
    side.name,
    i.name,
    i.faction;
