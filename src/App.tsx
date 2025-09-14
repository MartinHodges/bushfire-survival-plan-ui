import { useState, useEffect, useRef } from 'react'
import './App.css'

interface Message {
  type: string
  [key: string]: any
}

interface Choice {
  prompt: string
  choices: string[]
  message: string
  assessment: string
  level_label: string | null
  level: string | null
}

function App() {
  const [sessionId, setSessionId] = useState<string>('')
  const [motivation, setMotivation] = useState<string>('')
  const [beginSession, setBeginSession] = useState<boolean>(true)
  const [currentQuestions, setCurrentQuestions] = useState<string[] | null>(null)
  const [currentChoice, setCurrentChoice] = useState<Choice | null>(null)
  const [answers, setAnswers] = useState<{[key: string]: string}>({})
  const [plan, setPlan] = useState<string[]>([])
  const [isComplete, setIsComplete] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  
  const ws = useRef<WebSocket | null>(null)

  const connectWebSocket = () => {
    console.log('Connecting to WebSocket...')
    ws.current = new WebSocket('ws://localhost:8000/ws')
    
    ws.current.onopen = () => {
      setIsConnected(true)
    }
    
    ws.current.onmessage = (event) => {
      const message: Message = JSON.parse(event.data)
      console.log('Received:', message)
      
      switch (message.type) {
        case 'session_started':
          setSessionId(message.session_id)
          break
        case 'questions':
          setCurrentQuestions(message.questions)
          setCurrentChoice(null)
          break
        case 'choice':
          setCurrentChoice({
            prompt: message.prompt,
            choices: message.choices,
            message: message.message,
            assessment: message.assessment,
            level_label: message.level_label,
            level: message.level
          })
          setCurrentQuestions(null)
          break
        case 'plan_complete':
          setPlan(message.plan)
          setIsComplete(true)
          break
        case 'error':
          console.error('Error:', message.message)
          break
      }
    }
    
    ws.current.onclose = () => {
      setIsConnected(false)
      setSessionId('')
      setBeginSession(true)
      setCurrentQuestions(null)
      setCurrentChoice(null)
      setAnswers({})
      setPlan([])
      setIsComplete(false)

      // Reconnect after 3 seconds
      setTimeout(connectWebSocket, 3000)
    }
  }

  useEffect(() => {
    connectWebSocket()
    
    return () => {
      ws.current?.close()
    }
  }, [])

  const startSession = () => {
    if (ws.current && motivation.trim()) {
      setBeginSession(false)
      ws.current.send(JSON.stringify({
        type: 'start_session',
        motivation: motivation
      }))
    }
  }

  const submitAnswers = () => {
    if (ws.current) {
      ws.current.send(JSON.stringify({
        type: 'user_response',
        answers: answers
      }))
      setAnswers({})
      setCurrentQuestions([])
    }
  }

  const submitChoice = (choice: string) => {
    if (ws.current) {
      ws.current.send(JSON.stringify({
        type: 'user_response',
        answers: choice
      }))
      setCurrentChoice(null)
    }
  }

  const handleAnswerChange = (question: string, answer: string) => {
    setAnswers(prev => ({...prev, [question]: answer}))
  }

  const savePlanAsPDF = async (htmlToConvert: string) => {
    try {
      const response = await fetch('http://localhost:3080/generate-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: htmlToConvert
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'bushfire-plan.pdf'
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      console.error('Error generating PDF:', error)
    }
  }


  // this removes any ``` demarcation that the LLM may include
  const cleanHTML = (html: string[]):string => {
    let text = ''
    let demarks = html.filter(l => l.includes("```")).length
    if (demarks === 0) {
      text = html.join('')
    } else {
      let demarkFound = false
      for (const line of html) {
        const demarcation = line.includes("```")
        if (demarkFound) {
          if (demarcation) {
            break
          }
          text += line
        }
        demarkFound = demarcation || demarkFound
      }
    }
    return text
  }

  if (!isConnected) {
    return <div className="app">Looking for server...</div>
  }

  const begin = sessionId && beginSession
  const showPlan = !begin && isComplete
  const questions = !showPlan && currentQuestions && currentQuestions?.length > 0
  const choices = !questions && currentChoice && currentChoice.choices.length > 0
  const analysing = !begin && !questions && !choices && !showPlan

  let planHTML = showPlan ? cleanHTML(plan) : ''

  return (
    <div className="app">
      <h1>Bushfire Plan Generator</h1>
      {begin && (
       <div className="start-section">
          <h2>Tell us why you want to create a bushfire plan:</h2>
          <textarea
            value={motivation}
            onChange={(e) => setMotivation(e.target.value)}
            rows={4}
            cols={50}
            placeholder="Enter your motivation..."
          />
          <br />
          <button onClick={startSession}>Start Planning</button>
        </div>
      )}

      {questions && (
        <div className="questions-section">
          <h3>Please answer these questions:</h3>
          {currentQuestions.map((question, index) => (
            <div key={index} className="question">
              <label>{question}</label>
              <br />
              <input
                type="text"
                value={answers[question] || ''}
                onChange={(e) => handleAnswerChange(question, e.target.value)}
                placeholder="Your answer..."
              />
            </div>
          ))}
          <button onClick={submitAnswers}>Submit Answers</button>
        </div>
      )}
      
      {choices && (
        <div className="choice-section">
          {(currentChoice.message || currentChoice.assessment) && (
              <h3>Summary</h3>
          )}
          {currentChoice.message && (
            <p>{currentChoice.message}</p>
          )}
          {currentChoice.assessment && (
            <p>{currentChoice.assessment}</p>
          )}
          {currentChoice.level_label && (
            <>
              <h3>{currentChoice.level_label}</h3>
              <p>{currentChoice.level}</p>
            </>
          )}
          <h3>{currentChoice.prompt}</h3>
          {currentChoice.choices.map((choice, index) => (
            <button key={index} onClick={() => submitChoice(choice)}>
              {choice}
            </button>
          ))}
        </div>
      )}

      {showPlan && (
        <div className="plan-section">
          <h3>Your Bushfire Plan:</h3>
          {planHTML.length === 0 ?
           (
            <>
              <p>No plan has been generated.</p>
              <button onClick={() => {setBeginSession(true); setIsComplete(false); setPlan([])}}>Start Again</button>
            </>
           ) : (
            <>
              <p>Below is your bushfire plan. You can save it as a PDF for your records.</p>
              <button onClick={() => savePlanAsPDF(planHTML)} style={{marginBottom: '20px'}}>Save as PDF</button>
              <div dangerouslySetInnerHTML={{__html: planHTML}} />
            </>
           )
          }
        </div>
      )}

      {analysing && (
        <div className="analysing-section">
          <h3>Analysing...</h3>
        </div>
      )}
    </div>
  )
}

export default App