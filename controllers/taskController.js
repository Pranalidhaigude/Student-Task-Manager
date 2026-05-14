const connection = require("../config/db");

/* =========================
   SHOW TASKS
========================= */

module.exports.getTasks = (req,res)=>{

    let q = `
    SELECT * FROM tasks
    WHERE user_id=?
    `;

    connection.query(
        q,
        [req.session.userId],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Database Error");
            }

            res.render("tasks",{
                tasks: result
            });
        }
    );
};

/* =========================
   ADD TASK PAGE
========================= */

module.exports.addTaskPage = (req,res)=>{
    res.render("addTask");
};

/* =========================
   ADD TASK
========================= */

module.exports.addTask = (req,res)=>{

    let {
        title,
        description,
        priority
    } = req.body;

    let q = `
    INSERT INTO tasks
    (title,description,priority,status,user_id)
    VALUES(?,?,?,?,?)
    `;

    connection.query(
        q,
        [
            title,
            description,
            priority,
            "Pending",
            req.session.userId
        ],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Insert Error");
            }

            res.redirect("/tasks");
        }
    );
};

/* =========================
   EDIT TASK PAGE
========================= */

module.exports.editTaskPage = (req,res)=>{

    let { id } = req.params;

    let q = `
    SELECT * FROM tasks
    WHERE id=?
    `;

    connection.query(q,[id],(err,result)=>{

        if(err){
            console.log(err);
            return res.send("Error");
        }

        res.render("editTask",{
            task: result[0]
        });
    });
};

/* =========================
   UPDATE TASK
========================= */

module.exports.updateTask = (req,res)=>{

    let { id } = req.params;

    let {
        title,
        description,
        priority,
        status
    } = req.body;

    let q = `
    UPDATE tasks
    SET title=?,
    description=?,
    priority=?,
    status=?
    WHERE id=?
    `;

    connection.query(
        q,
        [
            title,
            description,
            priority,
            status,
            id
        ],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Update Error");
            }

            res.redirect("/tasks");
        }
    );
};

/* =========================
   DELETE TASK
========================= */

module.exports.deleteTask = (req,res)=>{

    let { id } = req.params;

    let q = `
    DELETE FROM tasks
    WHERE id=?
    `;

    connection.query(q,[id],(err,result)=>{

        if(err){
            console.log(err);
            return res.send("Delete Error");
        }

        res.redirect("/tasks");
    });
};