import re
import joblib
import nltk
import pandas as pd
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB
from sklearn.svm import LinearSVC

# Download required NLTK resources (punkt_tab is needed for newer NLTK versions)
nltk.download("punkt", quiet=True)
nltk.download("punkt_tab", quiet=True)
nltk.download("stopwords", quiet=True)
nltk.download("wordnet", quiet=True)

stop_words = set(stopwords.words("english"))
lemmatizer = WordNetLemmatizer()


def clean_text(text: str) -> str:
    text = str(text).lower()
    text = re.sub(r"[^a-z\s]", " ", text)
    tokens = word_tokenize(text)
    tokens = [
        lemmatizer.lemmatize(w)
        for w in tokens
        if w not in stop_words and len(w) > 1
    ]
    return " ".join(tokens)


CSV_PATH = "aa_dataset-tickets-multi-lang-5-2-50-version.csv"

# 1. Load dataset & filter to English tickets
df = pd.read_csv(CSV_PATH)
print(f"Total rows in CSV: {len(df)}")

df = df[df["language"].astype(str).str.lower().str.strip() == "en"].copy()
df["full_text"] = df["subject"].fillna("").astype(str) + " " + df["body"].fillna("").astype(str)

# Drop missing labels & duplicates
df = df.dropna(subset=["queue", "priority"])
df = df[df["full_text"].str.strip().str.len() > 10]
df = df.drop_duplicates(subset=["full_text"])


def normalize_priority(val):
    v = str(val).strip().lower()
    if v in {"high", "critical", "3"}:
        return "High"
    if v in {"medium", "2"}:
        return "Medium"
    return "Low"


df["clean_priority"] = df["priority"].apply(normalize_priority)
print(f"Unique English rows used for training: {len(df)}")

# 2. Clean text using NLTK
print("Cleaning text with NLTK (tokenization, stopwords, lemmatization)...")
df["cleaned_text"] = df["full_text"].apply(clean_text)

# 3. TF-IDF Vectorization
vectorizer = TfidfVectorizer(
    max_features=25000,
    ngram_range=(1, 2),
    sublinear_tf=True,
)
X = vectorizer.fit_transform(df["cleaned_text"])
y_category = df["queue"]
y_priority = df["clean_priority"]

# 4. Compare all 3 models (80/20 split)
X_train, X_test, y_train, y_test = train_test_split(
    X, y_category, test_size=0.2, random_state=42, stratify=y_category
)

models = {
    "Multinomial Naive Bayes": MultinomialNB(),
    "Logistic Regression": LogisticRegression(max_iter=1000, class_weight="balanced"),
    "Linear SVM": LinearSVC(class_weight="balanced", random_state=42),
}

print("\n--- Category Classification Benchmark ---")
for name, clf in models.items():
    clf.fit(X_train, y_train)
    preds = clf.predict(X_test)
    acc = accuracy_score(y_test, preds) * 100
    f1 = f1_score(y_test, preds, average="weighted")
    print(f"{name:25s} | Accuracy: {acc:.2f}% | Weighted F1: {f1:.4f}")

# 5. Evaluate Priority Model
Xp_train, Xp_test, yp_train, yp_test = train_test_split(
    X, y_priority, test_size=0.2, random_state=42, stratify=y_priority
)
pri_eval = LinearSVC(class_weight="balanced", random_state=42)
pri_eval.fit(Xp_train, yp_train)
pri_acc = accuracy_score(yp_test, pri_eval.predict(Xp_test)) * 100
print(f"\nPriority Model (Linear SVM) | Accuracy: {pri_acc:.2f}%")

# 6. Train final Linear SVM models on 100% of English data & save .pkl files
final_cat_model = LinearSVC(class_weight="balanced", random_state=42)
final_cat_model.fit(X, y_category)

final_pri_model = LinearSVC(class_weight="balanced", random_state=42)
final_pri_model.fit(X, y_priority)

joblib.dump(vectorizer, "tfidf_vectorizer.pkl")
joblib.dump(final_cat_model, "category_model.pkl")
joblib.dump(final_pri_model, "priority_model.pkl")

print("\nSaved new .pkl files successfully!")
print("Detected queues:", list(final_cat_model.classes_))