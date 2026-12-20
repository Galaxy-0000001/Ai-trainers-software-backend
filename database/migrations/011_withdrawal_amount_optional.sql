-- Trainers add payments without the Greenlite amount; an admin fills it in later.
ALTER TABLE payments MODIFY COLUMN withdrawal_amount DECIMAL(12, 2) NULL COMMENT 'Greenlite amount in INR';
