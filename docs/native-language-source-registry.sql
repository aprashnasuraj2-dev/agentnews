-- Idempotent source-registry configuration for native-language desks.
-- Apply only after deploying sourceDesk/inSourceDesk admission.
-- Existing historical articles and source references are retained.
INSERT OR IGNORE INTO sources(id,name,kind,feed_url,homepage_url,language,enabled,trust_level,fetch_interval_min) VALUES
('global-world-bbc','BBC News – World','rss','https://feeds.bbci.co.uk/news/world/rss.xml','https://bbc.co.uk','en',1,85,30),
('global-world-aljazeera','Al Jazeera – World','rss','https://www.aljazeera.com/xml/rss/all.xml','https://www.aljazeera.com','en',1,80,30),
('global-tech-ars','Ars Technica','rss','https://feeds.arstechnica.com/arstechnica/index/','https://arstechnica.com','en',1,85,30),
('global-tech-verge','The Verge','rss','https://www.theverge.com/rss/index.xml','https://www.theverge.com','en',1,80,30);
UPDATE sources SET enabled=0 WHERE language='en' AND id NOT LIKE 'global-world-%' AND id NOT LIKE 'global-tech-%' AND enabled=1;
UPDATE raw_articles SET status='ignored' WHERE status='queued' AND source_id IN (SELECT id FROM sources WHERE enabled=0);
