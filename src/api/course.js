import request from "@/utils/request";

/**
 * 查询课程列表
 */
export const getCourseListService = (params) => {
    return request.get('/teacher/course/page', {params});
}

/**
 * 新增课程
 */
export const addCourseService = (data) => {
    return request.post('/teacher/course/add', data);
}

/**
 * 修改课程
 */
export const updateCourseService = (data) => {
    return request.put('/teacher/course/update', data);
}

/**
 * 根据ID获取课程信息
 */
export const getCourseByIdService = (id) => {
    return request.get(`/teacher/course/detail/${id}`);
}

/**
 * 删除课程（支持批量）
 */
export const deleteCourseService = (ids) => {
    if (!ids || ids.length === 0) {
        return Promise.reject(new Error('请选择要删除的课程'));
    }
    const idsStr = ids.join(',');
    return request.delete('/teacher/course/delete', {
        params: {
            ids: idsStr
        }
    });
}

/**
 * 更新课程状态
 */
export const updateCourseStatusService = (data) => {
    return request.put('/teacher/course/updateStatus', data);
}

/**
 * 导出课程数据
 */
export const exportCourseService = (params) => {
    return request.get('/teacher/course/export', {params, responseType: 'blob'})
}

/**
 * 获取学院/专业树形列表
 */
export const getCollegeMajorTreeService = () => {
    return request.get('/teacher/course/collegeMajorTree');
}

/**
 * 分页查询获取班级列表
 */
export const getClassListService = (params) => {
    return request.get('/teacher/course/classList', {params});
}

/**
 * 为课程分配班级
 */
export const assignClassToCourseService = (data) => {
    return request.post('/teacher/course/assignClass', data);
}
