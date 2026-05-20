import React, { useState, useEffect } from 'react';
import axios from 'axios';

// URL of our FastAPI backend running in Docker
const API_URL = 'http://localhost:8080/api/feedback';

function App() {
  const [text, setText] = useState('');
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch all existing feedback when the component mounts
  const fetchFeedback = async () => {
    try {
      const response = await axios.get(API_URL);
      setFeedbackList(response.data.data);
    } catch (err) {
      console.error("Error fetching feedback:", err);
      setError("Failed to load feedback list. Is the backend running?");
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, []);

  // Handle Form Submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    setError('');
    
    try {
      const response = await axios.post(API_URL, { text });
      // ES6 Spread Operator to append new feedback to the top of the list instantly
      setFeedbackList((prevList) => [response.data, ...prevList]);
      setText(''); // Clear input
    } catch (err) {
      console.error("Error submitting feedback:", err);
      setError("Failed to analyze sentiment. Check backend connection.");
    } finally {
      setLoading(false);
    }
  };

  // Helper functions for dynamic UI coloring based on sentiment
  const getBadgeColor = (label) => {
    switch (label) {
      case 'Positive': return '#d4edda'; // Soft Green
      case 'Negative': return '#f8d7da'; // Soft Red
      default: return '#e2e3e5';        // Soft Grey
    }
  };

  const getTextColor = (label) => {
    switch (label) {
      case 'Positive': return '#155724';
      case 'Negative': return '#721c24';
      default: return '#383d41';
    }
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>GCP Sentiment Analyzer</h1>
        <p style={styles.subtitle}>Submit customer feedback and analyze it in real-time using Google Cloud APIs</p>
      </header>

      <main style={styles.main}>
        {/* Form Component */}
        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Submit Customer Feedback</h2>
          <form onSubmit={handleSubmit} style={styles.form}>
            <textarea
              style={styles.textarea}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="e.g. 'The customer service was great, but the delivery took too long.'"
              rows="4"
              disabled={loading}
            />
            <button type="submit" style={styles.button} disabled={loading || !text.trim()}>
              {loading ? 'Analyzing...' : 'Analyze & Save'}
            </button>
          </form>
          {error && <p style={styles.error}>{error}</p>}
        </section>

        {/* Dashboard History Component */}
        <section style={styles.card}>
          <h2 style={styles.sectionTitle}>Feedback History Dashboard</h2>
          {feedbackList.length === 0 ? (
            <p style={styles.noData}>No feedback analyzed yet.</p>
          ) : (
            <div style={styles.listList}>
              {feedbackList.map((item) => (
                <div key={item.id} style={styles.feedbackItem}>
                  <p style={styles.feedbackText}>"{item.text}"</p>
                  <div style={styles.meta}>
                    <span style={{
                      ...styles.badge,
                      backgroundColor: getBadgeColor(item.sentiment_label),
                      color: getTextColor(item.sentiment_label)
                    }}>
                      {item.sentiment_label} (Score: {item.sentiment_score.toFixed(2)})
                    </span>
                    <span style={styles.date}>
                      {new Date(item.timestamp).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// Simple and clean UI styling (Inline CSS)
const styles = {
  container: {
    fontFamily: 'system-ui, sans-serif',
    maxWidth: '1000px',
    margin: '0 auto',
    padding: '40px 20px',
    backgroundColor: '#f8f9fa',
    minHeight: '100vh',
  },
  header: {
    textAlign: 'center',
    marginBottom: '40px',
  },
  title: {
    color: '#1a73e8',
    fontSize: '2.5rem',
    margin: '0 0 10px 0',
  },
  subtitle: {
    color: '#5f6368',
    fontSize: '1.1rem',
  },
  main: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '30px',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    padding: '30px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
  },
  sectionTitle: {
    color: '#202124',
    margin: '0 0 20px 0',
    fontSize: '1.5rem',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '15px',
  },
  textarea: {
    padding: '12px',
    borderRadius: '8px',
    border: '1px solid #dadce0',
    fontSize: '1rem',
    fontFamily: 'inherit',
    resize: 'vertical',
  },
  button: {
    backgroundColor: '#1a73e8',
    color: '#ffffff',
    border: 'none',
    padding: '12px',
    borderRadius: '8px',
    fontSize: '1rem',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'background-color 0.2s',
  },
  error: {
    color: '#d93025',
    marginTop: '10px',
    fontSize: '0.9rem',
  },
  noData: {
    color: '#5f6368',
    fontStyle: 'italic',
  },
  listList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
    maxHeight: '500px',
    overflowY: 'auto',
  },
  feedbackItem: {
    borderBottom: '1px solid #e8eaed',
    paddingBottom: '15px',
  },
  feedbackText: {
    color: '#202124',
    fontSize: '1rem',
    margin: '0 0 10px 0',
    lineHeight: '1.5',
  },
  meta: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '0.85rem',
    fontWeight: 'bold',
  },
  date: {
    color: '#5f6368',
    fontSize: '0.8rem',
  },
};

export default App;