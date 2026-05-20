# backend/main.py
import os
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google.cloud import language_v1
from google.cloud import firestore

# Initialize FastAPI app
app = FastAPI(title="GCP Sentiment Analyzer API")

# Configure CORS so our React frontend can talk to this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, change to specific frontend domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- GCP Initialization ---
# Check if we are running locally via Docker Compose
USE_LOCAL_MOCK_NLP = os.environ.get("USE_LOCAL_MOCK_NLP") == "true"

try:
    # If FIRESTORE_EMULATOR_HOST is set, the client automatically uses the local emulator!
    db = firestore.Client(project=os.environ.get("GOOGLE_CLOUD_PROJECT", "local-test-project"))
    
    if not USE_LOCAL_MOCK_NLP:
        language_client = language_v1.LanguageServiceClient()
except Exception as e:
    print(f"Error initializing GCP clients: {e}")

# --- Helper to mock the ML API locally ---
def mock_analyze_sentiment(text: str):
    """A simple mock to simulate GCP NLP locally based on keywords."""
    text_lower = text.lower()
    if "good" in text_lower or "great" in text_lower or "love" in text_lower:
        return 0.8, 0.8 # Score, Magnitude
    elif "bad" in text_lower or "terrible" in text_lower or "hate" in text_lower:
        return -0.8, 0.8
    return 0.0, 0.0 # Neutral

# Pydantic models for Request/Response validation (Best Practice)
class FeedbackRequest(BaseModel):
    text: str

class FeedbackResponse(BaseModel):
    id: str
    text: str
    sentiment_score: float
    sentiment_magnitude: float
    sentiment_label: str
    timestamp: str

def determine_sentiment_label(score: float) -> str:
    if score > 0.2:
        return "Positive"
    elif score < -0.2:
        return "Negative"
    return "Neutral"

@app.post("/api/feedback", response_model=FeedbackResponse)
async def analyze_and_store_feedback(request: FeedbackRequest):
    try:
        if USE_LOCAL_MOCK_NLP:
            # Use local mock logic
            score, magnitude = mock_analyze_sentiment(request.text)
        else:
            # Use real GCP NLP API
            document = language_v1.Document(
                content=request.text, type_=language_v1.Document.Type.PLAIN_TEXT
            )
            sentiment = language_client.analyze_sentiment(
                request={"document": document}
            ).document_sentiment
            score, magnitude = sentiment.score, sentiment.magnitude

        label = determine_sentiment_label(score)
        timestamp = datetime.utcnow().isoformat()

        # 2. Store in Firestore (Automatically routes to Emulator if env var is set)
        doc_ref = db.collection("customer_feedback").document()
        data = {
            "text": request.text,
            "sentiment_score": score,
            "sentiment_magnitude": magnitude,
            "sentiment_label": label,
            "timestamp": timestamp
        }
        doc_ref.set(data)

        return FeedbackResponse(id=doc_ref.id, **data)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/feedback")
async def get_all_feedback():
    """
    Retrieves all stored feedback from Firestore for the React frontend dashboard.
    """
    try:
        docs = db.collection("customer_feedback").order_by(
            "timestamp", direction=firestore.Query.DESCENDING
        ).stream()
        
        results = []
        for doc in docs:
            doc_data = doc.to_dict()
            doc_data["id"] = doc.id
            results.append(doc_data)
            
        return {"data": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# For health checks (useful for GCP Cloud Run)
@app.get("/health")
async def health_check():
    return {"status": "ok"}