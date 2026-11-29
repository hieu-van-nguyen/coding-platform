import React, { useState, useEffect, useCallback } from 'react';
import { Typography, Box, Paper, MenuItem, Select, FormControl, InputLabel, Snackbar, Alert } from '@mui/material';
import Button from 'react-bootstrap/Button';
import Editor from '@monaco-editor/react';
import { auth, db } from '../firebase/config';
import { doc, setDoc } from 'firebase/firestore';

const MONACO_LANGUAGE_MAP = {
  'Java': 'java',
  'JavaScript': 'javascript',
  'Python': 'python',
  'C++': 'cpp',
};

const LANGUAGE_TEMPLATES = {
  'Java': `class Solution {\n    public void solve() {\n        // Your code here\n    }\n}`,
  'JavaScript': `/**\n * @return {}\n */\nvar solve = function() {\n    // Your code here\n};`,
  'Python': `class Solution:\n    def solve(self):\n        # Your code here\n        pass`,
  'C++': `class Solution {\npublic:\n    void solve() {\n        // Your code here\n    }\n};`
};

const MIN_LEFT_WIDTH = 200;
const MAX_LEFT_WIDTH = 800;
const KEYBOARD_RESIZE_STEP = 20;

const clampWidth = (width) => Math.max(MIN_LEFT_WIDTH, Math.min(width, MAX_LEFT_WIDTH));

function ProblemDetail({ problem, onBack }) {
  const [solution, setSolution] = useState('');
  const [language, setLanguage] = useState('Java');
  const [submitting, setSubmitting] = useState(false);
  const [leftWidth, setLeftWidth] = useState(400); // Initial width of the description panel
  const [toast, setToast] = useState({ open: false, message: '', severity: 'success' });

  const showToast = (message, severity) => setToast({ open: true, message, severity });
  const closeToast = (_event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    setToast(prev => ({ ...prev, open: false }));
  };

  useEffect(() => {
    setSolution(LANGUAGE_TEMPLATES[language] || '');
  }, [language]);

  const handleSubmit = async () => {
    const user = auth.currentUser;
    if (!user) {
      showToast('Please log in to submit your solution.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const ref = doc(db, `users/${user.uid}/submissions/${problem.id}`);
      await setDoc(ref, {
        solution: solution,
        language: language,
        submittedAt: Date.now(),
        problemId: problem.id,
        problemName: problem.problem
      }, { merge: true });
      showToast('Solution submitted successfully!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to submit solution: ' + err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Resizing logic. Pointer events cover mouse, touch and pen.
  const startResizing = useCallback((e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = leftWidth;

    // Stop the drag from selecting text on the page
    const previousUserSelect = document.body.style.userSelect;
    document.body.style.userSelect = 'none';

    const onPointerMove = (moveEvent) => {
      setLeftWidth(clampWidth(startWidth + moveEvent.clientX - startX));
    };

    const stopResizing = () => {
      document.body.style.userSelect = previousUserSelect;
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerup', stopResizing);
      document.removeEventListener('pointercancel', stopResizing);
    };

    document.addEventListener('pointermove', onPointerMove);
    document.addEventListener('pointerup', stopResizing);
    document.addEventListener('pointercancel', stopResizing);
  }, [leftWidth]);

  const handleResizerKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setLeftWidth(w => clampWidth(w - KEYBOARD_RESIZE_STEP));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setLeftWidth(w => clampWidth(w + KEYBOARD_RESIZE_STEP));
    } else if (e.key === 'Home') {
      e.preventDefault();
      setLeftWidth(MIN_LEFT_WIDTH);
    } else if (e.key === 'End') {
      e.preventDefault();
      setLeftWidth(MAX_LEFT_WIDTH);
    }
  };

  return (
    <Box sx={{ width: '100%', mt: 2, px: 2 }}>
      <Button variant="outline-secondary" onClick={onBack} className="mb-3">
        Back to List
      </Button>
      <Typography variant="h4" gutterBottom>
        {problem.problem}
      </Typography>

      <Box
        display="flex"
        style={{
          height: 'calc(100vh - 150px)',
          border: '1px solid #ddd',
          borderRadius: 8,
          overflow: 'hidden'
        }}
      >
        {/* Left Panel: Description */}
        <Paper
          elevation={0}
          style={{
            width: leftWidth,
            height: '100%',
            overflowY: 'auto',
            borderRight: '1px solid #ddd',
            padding: 20,
            backgroundColor: '#f9f9f9'
          }}
        >
          <Typography variant="h6" gutterBottom>
            Description
          </Typography>
          <Typography variant="body1" style={{ whiteSpace: 'pre-wrap' }}>
            {problem.description || 'No description available for this problem.'}
          </Typography>
        </Paper>

        {/* Resizer Handle */}
        <Box
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize description panel"
          aria-valuenow={leftWidth}
          aria-valuemin={MIN_LEFT_WIDTH}
          aria-valuemax={MAX_LEFT_WIDTH}
          tabIndex={0}
          onPointerDown={startResizing}
          onKeyDown={handleResizerKeyDown}
          sx={{
            width: 8,
            flexShrink: 0,
            cursor: 'col-resize',
            touchAction: 'none', // Keep touch drags from scrolling the page
            backgroundColor: '#eee',
            transition: 'background-color 0.2s',
            '&:hover, &:focus-visible': { backgroundColor: '#ccc', outline: 'none' }
          }}
        />

        {/* Right Panel: Solution */}
        <Paper
          elevation={0}
          style={{
            flexGrow: 1,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            padding: 20,
            boxSizing: 'border-box',
            overflow: 'hidden'
          }}
        >
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">
              Your Solution
            </Typography>
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Language</InputLabel>
              <Select
                value={language}
                label="Language"
                onChange={(e) => setLanguage(e.target.value)}
              >
                <MenuItem value="Java">Java</MenuItem>
                <MenuItem value="JavaScript">JavaScript</MenuItem>
                <MenuItem value="Python">Python</MenuItem>
                <MenuItem value="C++">C++</MenuItem>
              </Select>
            </FormControl>
          </Box>
          <Box sx={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
            mb: 2,
            minHeight: 0 // Important for flex children to shrink
          }}>
            <Editor
              height="100%"
              language={MONACO_LANGUAGE_MAP[language]}
              value={solution}
              onChange={(value) => setSolution(value)}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                automaticLayout: true,
                scrollBeyondLastLine: false,
                padding: { top: 10 },
              }}
            />
          </Box>
          <Box display="flex" justifyContent="flex-end" sx={{ pb: 1 }}>
            <Button
              variant="primary"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Solution'}
            </Button>
          </Box>
        </Paper>
      </Box>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={closeToast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={closeToast} severity={toast.severity} variant="filled" sx={{ width: '100%' }}>
          {toast.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default ProblemDetail;
