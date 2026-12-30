import type { Todo } from "../App"

interface TodoComponents {
    length: number
    todo: Todo
    index: number
    todoDone: (todo: Todo) => void
}

const TodoItem = ({
    length,
    index,
    todo,
    todoDone
}: TodoComponents) => {

    return (
        <div key={todo.id}>
            <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between"
            }}>
                <p id={String(todo.id)} style={{ textAlign: 'left', backgroundColor: !todo.done ? "" : "greenyellow" }}>
                    {!todo.done ? todo.todo : <s>{todo.todo}</s>}
                </p>
                <button onClick={() => { todoDone(todo) }} disabled={todo.done}>{todo.done ? "Done" : "Mark done"}</button>
            </div>
            {index < length - 1 && <hr />}
        </div>
    )
}

export default TodoItem