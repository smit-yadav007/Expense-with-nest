export const sendSuccess = (message: string, data: any = null) => ({
  success: true,
  message,
  data,
  error: null,
});

export const sendError = (message: string, error: any = null) => ({
  success: false,
  message,
  data: null,
  error,
});
