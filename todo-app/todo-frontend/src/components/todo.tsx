import type { Todo } from "../App"

interface TodoComponents {
    length: number
    todo: Todo
    index: number
    todoDone: (todo:Todo) => void
}

const TodoItem = ({
    length,
    index,
    todo,
    todoDone
}: TodoComponents) => {

    return  (
        <div key={todo.id}>
            <p id={String(todo.id)} style={{ textAlign: 'left' }}>
                {todo.todo}
            </p>
            <button onClick={() => {todoDone(todo)}} disabled={todo.done}>{todo.done ? "Done" : "Mark done"}</button>
            {index < length - 1 && <hr />}
        </div>
    )
}

export default TodoItem