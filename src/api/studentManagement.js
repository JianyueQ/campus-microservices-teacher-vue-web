import request from "@/utils/request";

/**
 * 分页查询学生列表
 */
export const getStudentListService = (params) => {
    return request.get('/teacher/student/list', {params});
}
/**
 * 查询课程列表
 */
export const getCourseListService = (params) => {
    return request.get('/teacher/student/course/list', {params});
}
