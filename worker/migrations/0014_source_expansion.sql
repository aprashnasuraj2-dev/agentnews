-- Candidate public RSS endpoints; transport verified by existing health and backoff.
INSERT OR IGNORE INTO sources(id,name,feed_url,homepage_url,language,enabled,fetch_interval_min) VALUES
('onlinekhabar-ne','अनलाइनखबर','https://www.onlinekhabar.com/feed','https://www.onlinekhabar.com','ne',1,30),
('ratopati-ne','रातोपाटी','https://www.ratopati.com/feed','https://www.ratopati.com','ne',1,30),
('arthasarokar-ne','अर्थ सरोकार','https://arthasarokar.com/feed','https://arthasarokar.com','ne',1,30),
('onlinekhabar-en','OnlineKhabar English','https://english.onlinekhabar.com/feed','https://english.onlinekhabar.com','en',1,30);
UPDATE sources SET fetch_interval_min=30 WHERE enabled=1;
