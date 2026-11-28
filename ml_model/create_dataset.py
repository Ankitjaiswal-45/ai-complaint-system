import pandas as pd

data = [
    # IT & Wi-Fi
    ("Wi-Fi is completely down in Block B hostel", "IT & Wi-Fi", "High"),
    ("Internet speed in the computer lab is very slow", "IT & Wi-Fi", "Medium"),
    ("Cannot log in to the college ERP portal", "IT & Wi-Fi", "High"),
    ("Projector in Room 204 is not connecting to HDMI", "IT & Wi-Fi", "Medium"),
    ("Campus Wi-Fi disconnects every five minutes", "IT & Wi-Fi", "High"),
    ("Need password reset for my student email account", "IT & Wi-Fi", "Low"),

    # Hostel
    ("No water supply in the boys hostel since morning", "Hostel", "High"),
    ("Mess food quality was very poor today", "Hostel", "Medium"),
    ("Room 312 ceiling fan is making a loud noise", "Hostel", "Low"),
    ("Hot water geyser is not working in Hostel C", "Hostel", "Medium"),
    ("Washroom pipes are leaking badly on the 2nd floor", "Hostel", "High"),
    ("Hostel corridor lights are fused", "Hostel", "Low"),

    # Academics
    ("Exam timetable has two subjects clashing on the same day", "Academics", "High"),
    ("My attendance for Machine Learning is marked wrong", "Academics", "Medium"),
    ("Lab manuals have not been uploaded to the portal", "Academics", "Low"),
    ("Internal marks are missing from my semester result", "Academics", "High"),
    ("Need extra doubt-clearing classes for Algorithms", "Academics", "Low"),
    ("Assignment submission link is not working", "Academics", "Medium"),

    # Maintenance
    ("Air conditioner in Seminar Hall is not cooling", "Maintenance", "Medium"),
    ("Broken benches in Classroom 105 need repair", "Maintenance", "Low"),
    ("Short circuit sparks coming from corridor switchboard", "Maintenance", "High"),
    ("Drinking water cooler on the ground floor is leaking", "Maintenance", "High"),
    ("Classroom whiteboard is damaged and hard to erase", "Maintenance", "Low"),
    ("Main gate streetlight is broken", "Maintenance", "Medium"),

    # Library
    ("Required GATE preparation books are out of stock", "Library", "Low"),
    ("Library reading room AC is turned off", "Library", "Medium"),
    ("Online journal access is showing an expired license", "Library", "High"),
    ("Library book return scanner is not working", "Library", "Medium"),
    ("Quiet zone in the library is too noisy", "Library", "Low"),
    ("My library card is not being accepted at the desk", "Library", "Medium"),
]

# Duplicate slightly so train/test split has enough samples per class
df = pd.DataFrame(data * 3, columns=["text", "category", "priority"])
df.to_csv("complaints.csv", index=False)
print(f"Dataset created successfully with {len(df)} rows!")