const connection = require("../config/db");

/* =========================
   SHOW NOTES
========================= */

module.exports.getNotes = (req,res)=>{

    let q = `
    SELECT * FROM notes
    WHERE user_id=?
    `;

    connection.query(
        q,
        [req.session.userId],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Error");
            }

            res.render("notes",{
                notes: result
            });
        }
    );
};

/* =========================
   ADD NOTE
========================= */

module.exports.addNote = (req,res)=>{

    let {
        title,
        content
    } = req.body;

    let q = `
    INSERT INTO notes(title,content,user_id)
    VALUES(?,?,?)
    `;

    connection.query(
        q,
        [
            title,
            content,
            req.session.userId
        ],
        (err,result)=>{

            if(err){
                console.log(err);
                return res.send("Insert Error");
            }

            res.redirect("/notes");
        }
    );
};

/* =========================
   DELETE NOTE
========================= */

module.exports.deleteNote = (req,res)=>{

    let { id } = req.params;

    let q = `
    DELETE FROM notes
    WHERE id=?
    `;

    connection.query(q,[id],(err,result)=>{

        if(err){
            console.log(err);
            return res.send("Delete Error");
        }

        res.redirect("/notes");
    });
};