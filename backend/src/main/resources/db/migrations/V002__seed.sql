INSERT INTO accounts(name,type,icon,color,is_default,opening_balance_minor,balance_minor,created_at,updated_at) VALUES
    ('Cash','CASH','💵','#4CAF50',1,0,0,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Bank Account','BANK','🏦','#2196F3',0,0,0,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Other','OTHER','✨','#F44336',0,0,0,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'));

INSERT INTO categories(name,type,icon,color,is_default,created_at,updated_at) VALUES
    ('Food & Dining','EXPENSE','🍔','#FF6B6B',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Transportation','EXPENSE','🚗','#4ECDC4',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Shopping','EXPENSE','🛒','#45B7D1',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Entertainment','EXPENSE','🎬','#96CEB4',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Bills & Utilities','EXPENSE','💡','#FFEAA7',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Health','EXPENSE','🏥','#DDA0DD',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Education','EXPENSE','📚','#98D8C8',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Travel','EXPENSE','✈️','#F7DC6F',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Other','EXPENSE','📦','#BDC3C7',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Salary','INCOME','💰','#2ECC71',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Freelance','INCOME','💼','#3498DB',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Investment','INCOME','📈','#9B59B6',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Gift','INCOME','🎁','#E74C3C',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    ('Other','INCOME','💵','#95A5A6',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'));
