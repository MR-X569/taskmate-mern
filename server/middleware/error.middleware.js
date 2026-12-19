function formatValidationError(error) {
  return Object.values(error.errors)
    .map((item) => {
      if (item.name === 'CastError') {
        return item.path === 'dueDate' ? 'Invalid due date' : `Invalid ${item.path}`
      }
      return item.message
    })
    .join(', ')
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)

  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: formatValidationError(error) })
  }

  if (error.name === 'CastError') {
    const message = error.path === 'dueDate' ? 'Invalid due date' : 'Invalid task ID'
    return res.status(400).json({ message })
  }

  if (error.type === 'entity.parse.failed' || (error instanceof SyntaxError && error.status === 400)) {
    return res.status(400).json({ message: 'Invalid JSON payload' })
  }

  if (error.type === 'entity.too.large' || error.status === 413) {
    return res.status(413).json({ message: 'Request payload is too large' })
  }

  const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 500
  if (status >= 500) {
    return res.status(status).json({ message: 'Internal server error' })
  }

  return res.status(status).json({ message: error.message || 'Request failed' })
}
