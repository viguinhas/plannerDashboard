import React, { useState } from 'react'
import { type Task } from '../data/schema'

type TasksContextType = {
  selectedTask: Task | null
  setSelectedTask: React.Dispatch<React.SetStateAction<Task | null>>
  pendingTaskIds: Set<string>
  onCompleteTask: (task: Task) => void
}

const TasksContext = React.createContext<TasksContextType | null>(null)

interface TasksProviderProps {
  children: React.ReactNode
  pendingTaskIds: Set<string>
  onCompleteTask: (task: Task) => void
}

export function TasksProvider({
  children,
  pendingTaskIds,
  onCompleteTask,
}: TasksProviderProps) {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)

  return (
    <TasksContext
      value={{
        selectedTask,
        setSelectedTask,
        pendingTaskIds,
        onCompleteTask,
      }}
    >
      {children}
    </TasksContext>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTasks = () => {
  const tasksContext = React.useContext(TasksContext)

  if (!tasksContext) {
    throw new Error('useTasks has to be used within <TasksProvider>')
  }

  return tasksContext
}
