import { useState, useEffect } from 'react'
import TodoItem from './components/todo'

export interface Todo {
  id: number
  todo: string
  done: boolean
}

const API_URL = import.meta.env.VITE_API_URL || ''

function App() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [health, setHealth] = useState<boolean | null>(null)
  const [inputValue, setInputValue] = useState('')
  const [flashMessage, setFlashMessage] = useState<string | null>(null)

  useEffect(() => {
    checkHealth()
    fetchTodos()
  }, [])

  async function checkHealth() {
    try {
      const response = await fetch(`${API_URL}/healthz`)
      console.log(response.ok)
      setHealth((current) => current ?? response.ok)
    } catch (err) {
      console.log(err)
      setHealth((current) => current ?? false)
    }
  }

  async function fetchTodos() {
    try {
      const response = await fetch(`${API_URL}/todos`)
      if (!response.ok) throw new Error('Failed to fetch todos')
      const data: Todo[] = await response.json()
      setTodos(data)
      console.info(data)
    } catch (error) {
      setHealth(false)
      console.error('Error fetching todos:', error)
    }
  }

  async function toggleHealthz() {
    try {
      const response = await fetch(`${API_URL}/toggle`, { method: "POST" })
      if (!response.ok) throw new Error('Failed to toggle')
      window.location.reload()

    }
    catch (err) {
      console.log(err)
    }

  }

  async function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault()
    if (!inputValue.trim()) return

    try {
      const formData = new FormData()
      formData.append('todo', inputValue)

      const response = await fetch(`${API_URL}/todos`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) throw new Error('Failed to add todo')

      const data: Todo[] = await response.json()
      setTodos(data)
      setInputValue('')
      setFlashMessage('Todo added successfully!')

      setTimeout(() => setFlashMessage(null), 3000)
    } catch (error) {
      console.error('Error adding todo:', error)
      setFlashMessage('Failed to add todo.')
      setTimeout(() => setFlashMessage(null), 3000)
    }
  }
  const todoDone = async (todo : Todo) => {
    try {
    const response = await fetch(`${API_URL}/todos`, {
      method:"PUT",
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: todo.id,
        done: !todo.done,
      })
    })
    if (!response.ok) throw new Error("Failed to mark todo done")
    await fetchTodos()
    }
    catch (err) {
      console.log(err)
    }
  }

  if (health === null) {
    return (
      <main className="container py-4">
        <h1>Checking system health...</h1>
      </main>
    )
  }

  return (
    health ?
      <main className="container py-4">
        <div className="row justify-content-center">
          <div className="col-12 col-md-10 col-lg-8">
            <header className="mb-3">
              <h1 style={{ textAlign: 'center' }} className="h3 mb-0">
                Todo App
              </h1>
            </header>

            {flashMessage && (
              <div className="alert alert-info" role="alert">
                {flashMessage}
              </div>
            )}

            <div className="card border-0 shadow-sm">
              <div className="card-body p-4 text-center">
                <img
                  src={`${API_URL}/share/placeholder.jpg`}
                  alt="Shared server image"
                  className="img-fluid rounded shadow-sm"
                  style={{ maxWidth: '320px' }}
                />
                <div className='mt-4'>
                  <button className='btn btn-danger'
                    onClick={toggleHealthz}
                  >Toggle healthz</button>
                </div>
                <form className="mt-4" onSubmit={(e) => handleSubmit(e)}>
                  <div className="mb-3">
                    <label htmlFor="todo-input" className="form-label">
                      Todo
                    </label>
                    <input
                      id="todo-input"
                      type="text"
                      className="form-control"
                      placeholder="Write your todo"
                      maxLength={140}
                      required
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Submit
                  </button>
                </form>
                <div>
                  <hr />
                  {todos.map((todo, index) => (
                    <TodoItem
                      todo={todo}
                      index={index}
                      length={todos.length}
                      todoDone={todoDone(todo)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      : <main className='container py-4'>
        <div className="row justify-content-center">
          <div className="col-12 col-md-10 col-lg-8">
            <h1>SYSTEM FAILURE</h1>
            <p>Todo-app is currently unhealthy wait for system to recover</p>
          </div>
        </div>
      </main>
  )
}

export default App
