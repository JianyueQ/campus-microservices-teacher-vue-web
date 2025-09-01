import request from '@/utils/request'

// 登录的函数
export const loginUserService = (loginData) => {
    return request.post('/teacher/login', JSON.stringify(loginData), {
        headers: {
            'Content-Type': 'application/json'
        }
    });
};
//查询用户信息
export const userInfoService = () => {
    return request.get('/teacher/userInfo')
}
//修改用户基本信息
export const userUpdateService = (userData) => {
    return request.put('/teacher/update', userData)
}
//修改用户的密码
export const userUpdatePwdService = (pswData) => {
    return request.put('/teacher/updatePwd', pswData)
}
//退出登录
export const logoutService = () => {
    return request.post('/teacher/logout')
}
