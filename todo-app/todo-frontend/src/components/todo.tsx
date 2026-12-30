import type { Todo } from "../App"

interface TodoComponents {
    length: number
    todo: Todo
    index: number
}

const TodoItem = ({
    length,
    index,
    todo
}: TodoComponents) => {

    return (
        <div key={todo.id}>
            <p id={String(todo.id)} style={{ textAlign: 'left' }}>
                {todo.todo}
            </p>
            {index < length - 1 && <hr />}
        </div>
    )
}

export default TodoItem